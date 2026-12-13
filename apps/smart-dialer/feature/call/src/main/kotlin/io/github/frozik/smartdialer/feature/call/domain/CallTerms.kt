package io.github.frozik.smartdialer.feature.call.domain

/** What the filter says about an incoming call: final, or wait for the caller's name until a deadline. */
sealed interface GateAnswer {
  data class Final(val verdict: Verdict) : GateAnswer

  data class AwaitName(val deadlineMs: Long, val reason: DelayReason) : GateAnswer
}

sealed interface Verdict {
  data object Pass : Verdict

  data object Silence : Verdict

  /** [reply] is the group's SMS answer; with it the rejection cannot carry «unwanted». */
  data class Reject(val reply: String?) : Verdict
}

enum class DelayReason {
  NAME,
  ONE_RING,
  DEBUG_HOLD,
}

/** How a call that rings sounds: the local order, loudest first, the late quieter changes follow. */
enum class RingSound {
  SOUND,
  MODE_C,

  /** A call comes while another is talked on: the call-waiting tone in the earpiece, whatever the ringer says. */
  CALL_WAITING,
  VIBRATE,
  QUIET,
}

enum class RingerMode {
  NORMAL,
  VIBRATE,
  SILENT,
}

/** The phone's state a ringing call is shaped by: Telecom's extras, Do Not Disturb, the ringer switch. */
data class RingContext(val silentRingingRequested: Boolean, val suppressedByDnd: Boolean, val dndMutesCalls: Boolean, val ringerMode: RingerMode)

/** Why a call ended, as far as the end screen and the journal care. */
enum class EndCause {
  LOCAL,
  REMOTE,
  ERROR,
  MISSED,
  REJECTED,
  CANCELED,
  BUSY,
  ANSWERED_ELSEWHERE,
  OTHER,
}

/** How long «call ended» stays: the reference's own times, never extended. */
object DisconnectHold {
  private const val OWN_HANG_UP_MS = 200L
  private const val OTHER_SIDE_MS = 2_000L
  private const val ANY_OTHER_MS = 5_000L

  fun of(cause: EndCause): Long = when (cause) {
    EndCause.LOCAL -> OWN_HANG_UP_MS
    EndCause.REMOTE, EndCause.ERROR -> OTHER_SIDE_MS
    EndCause.MISSED, EndCause.REJECTED, EndCause.CANCELED -> 0
    EndCause.BUSY, EndCause.ANSWERED_ELSEWHERE, EndCause.OTHER -> ANY_OTHER_MS
  }
}

/** What the filter's journal keeps of a call once it ends: one per call. */
data class CallOutcome(val ringMs: Long?, val hfpRang: Boolean, val answeredWhileDelayed: Boolean, val cause: EndCause, val handedOff: Boolean)

enum class DeadlineKind {
  GATE,
  DELAY,
  SIM_CHOICE,
  END_HOLD,
}
