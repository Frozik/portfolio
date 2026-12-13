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
import org.junit.Assert.assertEquals
import org.junit.Test

class NameGateTest {
  private val clock =
    object : ScreeningClock {
      override fun elapsedMs() = 10_000L

      override fun wallMs() = 500L
    }

  private val stranger =
    ScreenedCall(
      number = "+31850000001",
      nameKnown = false,
      nameHidden = false,
      hfpConnected = false,
      wiredHeadset = false,
      carMode = false,
      emergencyCallbackMode = false,
      secondCall = false,
      createdWallMs = 0,
    )

  private val journal = mutableListOf<LedgerEntry>()

  private fun gate(holdMs: Long) = NameGate(clock, { holdMs }, journal::add, { true })

  private fun decide(holdMs: Long, call: ScreenedCall = stranger) = gate(holdMs).decide("call", call)

  @Test
  fun `without a hold every call rings`() {
    assertEquals(Screening.Ring, decide(holdMs = 0))
  }

  @Test
  fun `a hold waits for a stranger's name, within the silence limit`() {
    assertEquals(Screening.WaitForName(deadlineElapsedMs = 10_000 + 2_500, debug = true), decide(holdMs = 3_000))
  }

  @Test
  fun `a released call is journaled once, with how long it waited for the name`() {
    var now = 10_000L
    val ticking =
      object : ScreeningClock {
        override fun elapsedMs() = now

        override fun wallMs() = 500L
      }
    val gate = NameGate(ticking, { 3_000 }, journal::add, { true })
    gate.decide("call", stranger)
    now += 1_200
    gate.decideWithName("call", null)
    val outcome = ScreeningOutcome(ringMs = 4_000, hfpRang = false, answeredWhileWaiting = false, end = LedgerEnd.MISSED, handedOff = false)

    gate.release("call", outcome)
    gate.release("call", outcome)

    assertEquals(
      listOf(LedgerEntry(0, "+31850000001", LedgerVerdict.PASS, bypass = null, FirstStage.NOT_OURS, beforeUnlock = false, nameWaitMs = 1_200, outcome = outcome)),
      journal,
    )
  }

  @Test
  fun `a call that rang past the filter is journaled with the reason, never as waiting`() {
    val gate = gate(holdMs = 3_000)
    gate.bypassed("call", stranger.copy(emergencyCallbackMode = true), LedgerBypass.CALLBACK_MODE)
    gate.release("call", ScreeningOutcome(ringMs = 2_000, hfpRang = false, answeredWhileWaiting = false, end = LedgerEnd.LOCAL, handedOff = false))

    assertEquals(listOf(LedgerBypass.CALLBACK_MODE to null), journal.map { it.bypass to it.nameWaitMs })
  }

  @Test
  fun `a hidden number is never held`() {
    assertEquals(Screening.Ring, decide(holdMs = 3_000, stranger.copy(number = null)))
  }

  @Test
  fun `a caller the rules turn away, let through by another app's filter, comes without a sound and is journalled with its group`() {
    val gate = NameGate(clock, { 3_000 }, journal::add, { true }, rules(weighsNames = false) { _, _ -> Judgement("blocked", letsThrough = false) })

    assertEquals(Screening.Silence, gate.decide("call", stranger))
    gate.release("call", ScreeningOutcome(ringMs = null, hfpRang = false, answeredWhileWaiting = false, end = LedgerEnd.MISSED, handedOff = false))

    assertEquals(listOf(LedgerVerdict.SILENT to "blocked"), journal.map { it.verdict to it.groupId })
  }

  private fun rules(weighsNames: Boolean, mayReject: Boolean = false, judge: (String?, String?) -> Judgement?) = object : GateRules {
    override fun judge(rawNumber: String?, name: String?) = judge(rawNumber, name)

    override fun weighsNames() = weighsNames

    override fun mayReject() = mayReject

    override fun isContact(rawNumber: String?) = false
  }

  @Test
  fun `a rule by name holds the call for the name, and the name that comes turns the caller away`() {
    val couriers = rules(weighsNames = true, mayReject = true) { _, name -> Judgement(if (name == "Доставка") "couriers" else "strangers", letsThrough = name != "Доставка") }
    val gate = NameGate(clock, { 0 }, journal::add, { true }, couriers)

    assertEquals(Screening.WaitForName(deadlineElapsedMs = 10_000 + NAME_BUDGET_MS, debug = false), gate.decide("call", stranger.copy(createdWallMs = 500)))
    assertEquals(Screening.Reject, gate.decideWithName("call", "Доставка"))
  }

  @Test
  fun `without a rule by name a call is not held at all`() {
    val numbersOnly = rules(weighsNames = false) { _, _ -> Judgement("strangers", letsThrough = true) }

    assertEquals(Screening.Ring, NameGate(clock, { 0 }, journal::add, { true }, numbersOnly).decide("call", stranger))
  }

  @Test
  fun `«one ring» holds a stranger to the silence limit, and one who hangs up unheard is quieted in the log`() {
    val quieted = mutableListOf<Long>()
    val once =
      object : OneRing {
        override fun on() = true

        override fun quiet(createdWallMs: Long) {
          quieted += createdWallMs
        }
      }
    val gate = NameGate(clock, { 0 }, journal::add, { true }, rules(weighsNames = false) { _, _ -> null }, oneRing = once)

    assertEquals(Screening.WaitForName(deadlineElapsedMs = 10_000 + SILENCE_LIMIT_MS - 500, debug = false), gate.decide("call", stranger.copy(createdWallMs = 0)))
    gate.release("call", ScreeningOutcome(ringMs = null, hfpRang = false, answeredWhileWaiting = false, end = LedgerEnd.MISSED, handedOff = false))

    assertEquals(listOf(0L), quieted)
  }
}
