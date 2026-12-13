package io.github.frozik.smartdialer.feature.screening.application

import io.github.frozik.smartdialer.feature.screening.domain.FirstStage
import io.github.frozik.smartdialer.feature.screening.domain.LedgerBypass
import io.github.frozik.smartdialer.feature.screening.domain.LedgerEnd
import io.github.frozik.smartdialer.feature.screening.domain.LedgerEntry
import io.github.frozik.smartdialer.feature.screening.domain.LedgerVerdict
import io.github.frozik.smartdialer.feature.screening.domain.NAME_BUDGET_MS
import io.github.frozik.smartdialer.feature.screening.domain.SILENCE_LIMIT_MS
import io.github.frozik.smartdialer.feature.screening.domain.ScreenedCall
import io.github.frozik.smartdialer.feature.screening.domain.Screening
import io.github.frozik.smartdialer.feature.screening.domain.ScreeningOutcome
import io.github.frozik.smartdialer.feature.screening.domain.mayHoldOnce
import io.github.frozik.smartdialer.feature.screening.domain.mayWaitForName
import io.github.frozik.smartdialer.feature.screening.domain.nameDeadline

interface ScreeningClock {
  /** Time since boot, deep sleep included. */
  fun elapsedMs(): Long

  /** The wall clock, only to read Telecom's creation time against. */
  fun wallMs(): Long
}

/** How long a test build makes callers wait for their name; 0 — not at all. Release builds have none. */
fun interface NameHold {
  fun ms(): Long
}

/** The journal's one writer: a row a call, written off the call's thread. */
fun interface ScreeningLedger {
  fun record(entry: LedgerEntry)
}

/** Whether the phone has been unlocked since it started: before that only device-protected data is there. */
fun interface UnlockState {
  fun unlocked(): Boolean
}

/** No rules at all: every call rings. */
private object NoRules : GateRules {
  override fun judge(rawNumber: String?, name: String?): Judgement? = null

  override fun weighsNames() = false

  override fun mayReject() = false

  override fun isContact(rawNumber: String?) = false
}

/** «One ring»: a stranger's call is held silent its first seconds; one that hangs up meanwhile is no missed call. */
interface OneRing {
  fun on(): Boolean

  /** The call created at this moment rang only once: it is no missed call in the log. */
  fun quiet(createdWallMs: Long)
}

private data class Screened(
  val call: ScreenedCall,
  val beforeUnlock: Boolean,
  val waitSinceMs: Long?,
  val nameWaitMs: Long?,
  val bypass: LedgerBypass? = null,
  val judgement: Judgement? = null,
  /** Held for «one ring»: hung up meanwhile, it is no missed call. */
  val oneRing: Boolean = false,
)

/**
 * The gate before the filter's rules exist: every call rings, except that a test build can hold a
 * caller whose number is shown for the name, under the same conditions a rule by name will wait.
 * It keeps what it learnt of each call until the call is released, then journals it once.
 */
class NameGate(
  private val clock: ScreeningClock,
  private val hold: NameHold,
  private val ledger: ScreeningLedger,
  private val unlock: UnlockState,
  private val rules: GateRules = NoRules,
  private val nameBudgetMs: () -> Long = { NAME_BUDGET_MS },
  private val autoReply: AutoReply? = null,
  private val rejections: RejectionNotifier? = null,
  private val oneRing: OneRing? = null,
) {
  private val calls = mutableMapOf<String, Screened>()

  fun decide(callId: String, call: ScreenedCall): Screening {
    val judgement = rules.judge(call.number, call.callerName)
    if (judgement?.letsThrough == false) {
      calls[callId] = Screened(call, beforeUnlock = !unlock.unlocked(), waitSinceMs = null, nameWaitMs = null, judgement = judgement)
      return turnedAway()
    }
    val forName = call.callerName == null && rules.weighsNames()
    val heldOnce = oneRing?.on() == true && mayHoldOnce(call) && !rules.isContact(call.number)
    val waitMs = maxOf(hold.ms(), if (forName) nameBudgetMs() else 0, if (heldOnce) SILENCE_LIMIT_MS else 0)
    val waits = waitMs > 0 && call.number != null && (heldOnce || mayWaitForName(call))
    calls[callId] =
      Screened(call, beforeUnlock = !unlock.unlocked(), waitSinceMs = clock.elapsedMs().takeIf { waits }, nameWaitMs = null, judgement = judgement, oneRing = heldOnce)
    if (!waits) return Screening.Ring
    return Screening.WaitForName(nameDeadline(clock.elapsedMs(), clock.wallMs(), call.createdWallMs, waitMs), debug = !forName && !heldOnce)
  }

  /** A call that rings past the filter: nothing to decide, only a row to journal. */
  fun bypassed(callId: String, call: ScreenedCall, reason: LedgerBypass) {
    calls[callId] = Screened(call, beforeUnlock = !unlock.unlocked(), waitSinceMs = null, nameWaitMs = null, bypass = reason)
  }

  /** Decides again from what is known, the name still missing: no I/O. */
  fun decideWithoutName(callId: String): Screening = stopWaiting(callId)

  /** Decides again now that the name came: by the rules once more when one weighs names. */
  fun decideWithName(callId: String, callerName: String?): Screening {
    val decided = stopWaiting(callId)
    val screened = calls[callId] ?: return decided
    if (callerName == null || !rules.weighsNames()) return decided
    val judgement = rules.judge(screened.call.number, callerName)
    calls[callId] = screened.copy(judgement = judgement)
    if (judgement?.letsThrough != false) return decided
    if (rules.mayReject()) {
      autoReply?.after(screened.call.number, judgement)
      rejections?.rejected()
    }
    return turnedAway()
  }

  private fun turnedAway(): Screening = if (rules.mayReject()) Screening.Reject else Screening.Silence

  fun release(callId: String, outcome: ScreeningOutcome) {
    val screened = calls.remove(callId) ?: return
    if (screened.oneRing && outcome.ringMs == null && outcome.end == LedgerEnd.MISSED) oneRing?.quiet(screened.call.createdWallMs)
    val nameWaitMs = screened.nameWaitMs ?: screened.waitSinceMs?.let { clock.elapsedMs() - it }
    ledger.record(
      LedgerEntry(
        creationTimeMs = screened.call.createdWallMs,
        number = screened.call.number,
        verdict =
        when {
          screened.judgement?.letsThrough != false -> LedgerVerdict.PASS
          rules.mayReject() -> LedgerVerdict.REJECT
          else -> LedgerVerdict.SILENT
        },
        bypass = screened.bypass,
        firstStage = FirstStage.NOT_OURS,
        beforeUnlock = screened.beforeUnlock,
        nameWaitMs = nameWaitMs,
        outcome = outcome,
        groupId = screened.judgement?.groupId,
      ),
    )
  }

  private fun stopWaiting(callId: String): Screening {
    calls[callId]?.let { screened ->
      if (screened.waitSinceMs != null && screened.nameWaitMs == null) calls[callId] = screened.copy(nameWaitMs = clock.elapsedMs() - screened.waitSinceMs)
    }
    return Screening.Ring
  }
}
