package io.github.frozik.smartdialer.feature.call.application

import io.github.frozik.smartdialer.feature.call.domain.BypassReason
import io.github.frozik.smartdialer.feature.call.domain.CallEvent
import io.github.frozik.smartdialer.feature.call.domain.CallOutcome
import io.github.frozik.smartdialer.feature.call.domain.DeadlineKind
import io.github.frozik.smartdialer.feature.call.domain.DelayReason
import io.github.frozik.smartdialer.feature.call.domain.EndCause
import io.github.frozik.smartdialer.feature.call.domain.GATE_BUDGET_MS
import io.github.frozik.smartdialer.feature.call.domain.GateAnswer
import io.github.frozik.smartdialer.feature.call.domain.IncomingFacts
import io.github.frozik.smartdialer.feature.call.domain.RingContext
import io.github.frozik.smartdialer.feature.call.domain.RingSound
import io.github.frozik.smartdialer.feature.call.domain.RingerMode
import io.github.frozik.smartdialer.feature.call.domain.SIM_CHOICE_MS
import io.github.frozik.smartdialer.feature.call.domain.SessionPhase
import io.github.frozik.smartdialer.feature.call.domain.Verdict
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.advanceTimeBy
import kotlinx.coroutines.test.runCurrent
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

private const val CALL = "call-1"

@OptIn(ExperimentalCoroutinesApi::class)
class CallSessionsTest {
  private val scope = TestScope()
  private val now get() = scope.testScheduler.currentTime

  private val timer =
    object : DeadlineTimer {
      val armed = mutableMapOf<Pair<String, DeadlineKind>, Job>()

      override fun schedule(callId: String, atElapsedMs: Long, kind: DeadlineKind, fire: () -> Unit) {
        cancel(callId, kind)
        armed[callId to kind] =
          scope.launch {
            delay(atElapsedMs - now)
            armed.remove(callId to kind)
            fire()
          }
      }

      override fun cancel(callId: String, kind: DeadlineKind) {
        armed.remove(callId to kind)?.cancel()
      }
    }

  private val wake =
    object : WakeHold {
      val held = mutableMapOf<String, Long>()

      override fun hold(callId: String, forMs: Long) {
        held[callId] = forMs
      }

      override fun release(callId: String) {
        held.remove(callId)
      }
    }

  private val sound =
    object : CallSound {
      var playing: RingSound? = null
      val ready = mutableSetOf<String>()

      override fun prepare(callId: String, number: String?) {
        ready += callId
      }

      override fun ring(callId: String, sound: RingSound) {
        playing = sound
      }

      override fun stop(callId: String) {
        playing = null
      }

      override fun release(callId: String) {
        ready -= callId
      }
    }

  private val answer = CompletableDeferred<GateAnswer>()
  private val released = mutableListOf<CallOutcome>()

  private val gate =
    object : CallGate {
      var seenAsSecond: Boolean? = null
      var asked = false
      val bypassed = mutableListOf<BypassReason>()

      override suspend fun decide(callId: String, call: IncomingFacts, secondCall: Boolean): GateAnswer {
        seenAsSecond = secondCall
        asked = true
        return answer.await()
      }

      override fun bypassed(callId: String, call: IncomingFacts, reason: BypassReason) {
        bypassed += reason
      }

      override fun decideWithoutName(callId: String) = GateAnswer.Final(Verdict.Pass)

      override fun decideWithName(callId: String, callerName: String?) = GateAnswer.Final(Verdict.Silence)

      override fun release(callId: String, outcome: CallOutcome) {
        released += outcome
      }
    }

  private val telecom =
    object : TelecomCall {
      val commands = mutableListOf<String>()

      override fun ringContext() = RingContext(silentRingingRequested = false, suppressedByDnd = false, dndMutesCalls = false, ringerMode = RingerMode.NORMAL)

      override fun reject(reply: String?) {
        commands += "reject $reply"
      }

      override fun disconnect() {
        commands += "disconnect"
      }

      override fun answer() {
        commands += "answer"
      }

      override fun decline() {
        commands += "decline"
      }

      override fun hold() {
        commands += "hold"
      }

      override fun unhold() {
        commands += "unhold"
      }

      override fun playDtmf(digit: Char) {
        commands += "dtmf $digit"
      }

      override fun stopDtmf() {
        commands += "dtmf off"
      }

      override fun replies() = emptyList<String>()

      override fun simChoices() = listOf("SIM 1", "SIM 2")

      override fun chooseSim(index: Int) {
        commands += "sim $index"
      }

      override fun merge() {
        commands += "merge"
      }
    }

  private val notes = mutableListOf<String>()
  private val callNotes =
    object : CallNotes {
      override fun volumeWhileChecking(callId: String) {
        notes += "volume $callId"
      }

      override fun nameArrived(callId: String, afterMs: Long) {
        notes += "name $callId $afterMs"
      }
    }
  private val clock = CallClock { now }
  private val sessions = CallSessions(CallPorts(clock, timer, wake, sound, gate, callNotes, { false }), scope)
  private val stranger =
    IncomingFacts(
      number = "+31850000001",
      nameKnown = false,
      nameHidden = false,
      hfpConnected = false,
      wiredHeadset = false,
      carMode = false,
      emergencyCallbackMode = false,
      networkEmergency = false,
      emergencyNumber = false,
      createdWallMs = 0,
    )

  private fun phase() = sessions.calls.value.single().phase

  private fun ring(id: String = CALL) {
    sessions.incoming(id, telecom, stranger)
    scope.runCurrent()
  }

  @Test
  fun `a filter that never answers lets the call ring once its budget runs out`() {
    ring()
    assertEquals(SessionPhase.Deciding, phase())
    assertEquals(GATE_BUDGET_MS + WAKE_MARGIN_MS, wake.held[CALL])
    assertEquals(setOf(CALL), sound.ready)

    scope.advanceTimeBy(GATE_BUDGET_MS + 1)

    assertEquals(SessionPhase.Ringing(RingSound.SOUND), phase())
    assertEquals(RingSound.SOUND, sound.playing)
    assertTrue(wake.held.isEmpty())
  }

  @Test
  fun `a passing answer rings at once and lets the processor sleep`() {
    ring()
    answer.complete(GateAnswer.Final(Verdict.Pass))
    scope.runCurrent()

    assertEquals(SessionPhase.Ringing(RingSound.SOUND), phase())
    assertTrue(wake.held.isEmpty())
    assertTrue(timer.armed.isEmpty())
  }

  @Test
  fun `waiting for the name keeps the processor awake until the deadline, then the call is decided without it`() {
    ring()
    answer.complete(GateAnswer.AwaitName(deadlineMs = 2_000, reason = DelayReason.DEBUG_HOLD))
    scope.runCurrent()
    assertEquals(2_000 + WAKE_MARGIN_MS, wake.held[CALL])

    scope.advanceTimeBy(2_001)

    assertEquals(SessionPhase.Ringing(RingSound.SOUND), phase())
    assertTrue(wake.held.isEmpty())
  }

  @Test
  fun `a rejection reaches Telecom with the group's reply`() {
    ring()
    answer.complete(GateAnswer.Final(Verdict.Reject("Busy")))
    scope.runCurrent()

    assertEquals(listOf("reject Busy"), telecom.commands)
    assertEquals(null, sound.playing)
  }

  @Test
  fun `the silence key quiets every ringing call`() {
    ring()
    answer.complete(GateAnswer.Final(Verdict.Pass))
    scope.runCurrent()

    sessions.everyCall(CallEvent.SilenceRinger)

    assertEquals(SessionPhase.Silent(suppressedByDnd = false), phase())
    assertEquals(null, sound.playing)
  }

  @Test
  fun `a call that ends with no screen to show is gone, its deadlines with it, and the filter hears of it once`() {
    ring()
    sessions.on(CALL, CallEvent.TelecomDisconnected(EndCause.MISSED))
    sessions.on(CALL, CallEvent.TelecomDisconnected(EndCause.MISSED))
    scope.advanceTimeBy(GATE_BUDGET_MS + 1)

    assertEquals(emptyList<CallView>(), sessions.calls.value)
    assertTrue(timer.armed.isEmpty())
    assertTrue(wake.held.isEmpty())
    assertTrue(sound.ready.isEmpty())
    assertEquals(listOf(EndCause.MISSED), released.map { it.cause })
  }

  @Test
  fun `the volume key while the filter checks an unseen call only leaves a note`() {
    ring()
    answer.complete(GateAnswer.AwaitName(deadlineMs = 2_000, reason = DelayReason.DEBUG_HOLD))
    scope.runCurrent()

    sessions.everyCall(CallEvent.SilenceRinger)

    assertEquals(listOf("volume $CALL"), notes)
  }

  @Test
  fun `an outgoing call left without a SIM is given up`() {
    sessions.unscreened(CALL, telecom, CallDetails("+31850000001", nameKnown = false), UnscreenedStart.CHOOSING_SIM)

    scope.advanceTimeBy(SIM_CHOICE_MS + 1)

    assertEquals(listOf("disconnect"), telecom.commands)
    assertEquals(SessionPhase.Disconnecting, phase())
  }

  @Test
  fun `a hidden number stays hidden until the details show it`() {
    ring()
    sessions.details(CALL, CallDetails(number = null, nameKnown = false))
    assertEquals(false, sessions.calls.value.single().numberShown)
  }

  @Test
  fun `a name that comes while the call waits decides it at once, and the moment is noted`() {
    ring()
    answer.complete(GateAnswer.AwaitName(deadlineMs = 2_000, reason = DelayReason.DEBUG_HOLD))
    scope.runCurrent()
    scope.advanceTimeBy(700)

    sessions.details(CALL, CallDetails(number = "+31850000001", nameKnown = true))

    assertEquals(SessionPhase.Silent(suppressedByDnd = false), phase())
    assertEquals(listOf("name $CALL 700"), notes)
    assertTrue(wake.held.isEmpty())
  }

  @Test
  fun `the ringer switched to vibrate while the call rings makes it vibrate, and back to normal changes nothing`() {
    var mode = RingerMode.NORMAL
    val switchable =
      object : TelecomCall by telecom {
        override fun ringContext() = telecom.ringContext().copy(ringerMode = mode)
      }
    sessions.incoming(CALL, switchable, stranger)
    answer.complete(GateAnswer.Final(Verdict.Pass))
    scope.runCurrent()

    mode = RingerMode.VIBRATE
    sessions.ringContextChanged()
    mode = RingerMode.NORMAL
    sessions.ringContextChanged()

    assertEquals(SessionPhase.Ringing(RingSound.VIBRATE), phase())
    assertEquals(RingSound.VIBRATE, sound.playing)
  }

  @Test
  fun `a call that comes while another is talked on plays the call-waiting tone`() {
    sessions.unscreened("talking", telecom, CallDetails(null, nameKnown = false), UnscreenedStart.TALKING)

    ring()
    answer.complete(GateAnswer.Final(Verdict.Pass))
    scope.runCurrent()

    assertEquals(RingSound.CALL_WAITING, sound.playing)
  }

  @Test
  fun `an emergency services callback rings at once, the gate only told why`() {
    sessions.incoming(CALL, telecom, stranger.copy(emergencyCallbackMode = true))
    scope.runCurrent()

    assertEquals(SessionPhase.Ringing(RingSound.SOUND), phase())
    assertEquals(false, gate.asked)
    assertEquals(listOf(BypassReason.CALLBACK_MODE), gate.bypassed)
    assertTrue(wake.held.isEmpty())
  }

  @Test
  fun `a call that comes while another lives is a second call to the gate`() {
    ring()
    answer.complete(GateAnswer.Final(Verdict.Pass))
    scope.runCurrent()
    sessions.on(CALL, CallEvent.TelecomActive)

    ring("call-2")

    assertEquals(true, gate.seenAsSecond)
  }
}
