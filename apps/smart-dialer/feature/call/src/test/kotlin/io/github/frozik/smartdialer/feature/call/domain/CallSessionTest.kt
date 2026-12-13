package io.github.frozik.smartdialer.feature.call.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class CallSessionTest {
  private val normal = RingContext(silentRingingRequested = false, suppressedByDnd = false, dndMutesCalls = false, ringerMode = RingerMode.NORMAL)

  private fun env(nowMs: Long, ring: RingContext = normal, uiVisible: Boolean = true, otherCallTalking: Boolean = false) =
    CallEnvironment(nowMs, ring, uiVisible, primary = true, otherCallTalking = otherCallTalking)

  private fun incoming(hfp: Boolean = false) = CallSession.incoming(nowMs = 0, hfpConnected = hfp).session

  private fun CallSession.run(vararg steps: Pair<CallEvent, CallEnvironment>): Transition = steps.fold(Transition(this, emptyList())) { done, (event, at) ->
    val next = done.session.on(event, at)
    Transition(next.session, done.effects + next.effects)
  }

  private val pass = CallEvent.GateAnswered(GateAnswer.Final(Verdict.Pass))
  private val awaitName = CallEvent.GateAnswered(GateAnswer.AwaitName(deadlineMs = 2_000, reason = DelayReason.NAME))

  @Test
  fun `a new incoming call is silent and gives the gate its budget`() {
    val started = CallSession.incoming(nowMs = 10, hfpConnected = false)
    assertEquals(SessionPhase.Deciding, started.session.phase)
    assertEquals(listOf(CallEffect.ScheduleDeadline(10 + GATE_BUDGET_MS, DeadlineKind.GATE)), started.effects)
  }

  @Test
  fun `a gate that never answers lets the call ring`() {
    val done = incoming().run(CallEvent.GateTimedOut to env(300))
    assertEquals(SessionPhase.Ringing(RingSound.SOUND), done.session.phase)
    assertTrue(CallEffect.ReleaseWakeLock in done.effects)
  }

  @Test
  fun `a name before the deadline decides, at the deadline the call is decided without it`() {
    val byName = incoming().run(awaitName to env(50), CallEvent.GateAnswered(GateAnswer.Final(Verdict.Silence)) to env(1_999))
    assertEquals(SessionPhase.Silent(suppressedByDnd = false), byName.session.phase)

    val late = incoming().run(awaitName to env(50), CallEvent.DeadlineReached(DeadlineKind.DELAY) to env(2_000))
    assertEquals(SessionPhase.Deciding, late.session.phase)
    assertTrue(CallEffect.DecideWithoutName in late.effects)
  }

  @Test
  fun `a deadline the timer missed in deep sleep is caught up on the next event`() {
    val done = incoming().run(awaitName to env(50), CallEvent.StripShown to env(2_500))
    assertEquals(SessionPhase.Deciding, done.session.phase)
    assertTrue(CallEffect.DecideWithoutName in done.effects)
  }

  @Test
  fun `the caller hanging up while the filter waits ends the call with no end screen`() {
    val done = incoming().run(awaitName to env(50), CallEvent.TelecomDisconnected(EndCause.MISSED) to env(900))
    assertEquals(SessionPhase.Ended, done.session.phase)
    assertTrue(CallEffect.Remove in done.effects)
    assertEquals(1, done.effects.count { it is CallEffect.ReleaseGate })
  }

  @Test
  fun `an answer from a headset while the filter waits takes the call straight to talking`() {
    val done = incoming(hfp = true).run(awaitName to env(50), CallEvent.TelecomActive to env(600))
    assertEquals(SessionPhase.Active, done.session.phase)
    assertTrue(done.session.answeredWhileDelayed)
    assertTrue(CallEffect.CancelDeadline(DeadlineKind.DELAY) in done.effects)
  }

  @Test
  fun `a volume key while the call is seen silences it once the filter passes it`() {
    val done = incoming().run(awaitName to env(50), CallEvent.StripShown to env(400), CallEvent.SilenceRinger to env(500), pass to env(600))
    assertEquals(SessionPhase.Silent(suppressedByDnd = false), done.session.phase)
  }

  @Test
  fun `a volume key while the call is unseen only leaves a journal line`() {
    val done = incoming().run(awaitName to env(50), CallEvent.SilenceRinger to env(500), pass to env(600))
    assertEquals(SessionPhase.Ringing(RingSound.SOUND), done.session.phase)
    assertTrue(CallEffect.NoteVolumeWhileChecking in done.effects)
  }

  @Test
  fun `tapping the strip shows the call now, without its ringtone`() {
    val done = incoming().run(awaitName to env(50), CallEvent.RevealedByUser to env(700), pass to env(710))
    assertEquals(SessionPhase.Silent(suppressedByDnd = false), done.session.phase)
  }

  @Test
  fun `the ringing table — the first row that holds decides`() {
    fun ringsAs(ring: RingContext) = incoming().on(pass, env(100, ring)).session.phase
    assertEquals(SessionPhase.Silent(suppressedByDnd = false), ringsAs(normal.copy(silentRingingRequested = true)))
    assertEquals(SessionPhase.Silent(suppressedByDnd = true), ringsAs(normal.copy(suppressedByDnd = true, dndMutesCalls = true)))
    assertEquals(SessionPhase.Ringing(RingSound.MODE_C), ringsAs(normal.copy(dndMutesCalls = true)))
    assertEquals(SessionPhase.Ringing(RingSound.QUIET), ringsAs(normal.copy(ringerMode = RingerMode.SILENT)))
    assertEquals(SessionPhase.Ringing(RingSound.VIBRATE), ringsAs(normal.copy(ringerMode = RingerMode.VIBRATE)))
    assertEquals(SessionPhase.Ringing(RingSound.SOUND), ringsAs(normal))
  }

  @Test
  fun `while ringing, a change of Do Not Disturb or the ringer only ever makes it quieter`() {
    val ringing = incoming().run(pass to env(100, normal.copy(ringerMode = RingerMode.VIBRATE))).session
    assertEquals(ringing, ringing.on(CallEvent.RingContextChanged(normal), env(200)).session)
    assertEquals(SessionPhase.Ringing(RingSound.QUIET), ringing.on(CallEvent.RingContextChanged(normal.copy(ringerMode = RingerMode.SILENT)), env(200)).session.phase)
  }

  @Test
  fun `a late quieter answer silences a ringing call, a late pass changes nothing`() {
    val ringing = incoming().run(pass to env(100)).session
    assertEquals(ringing, ringing.on(pass, env(300)).session)
    val silenced = ringing.on(CallEvent.GateAnswered(GateAnswer.Final(Verdict.Silence)), env(300))
    assertEquals(SessionPhase.Silent(suppressedByDnd = false), silenced.session.phase)
  }

  @Test
  fun `a rejection with the group's reply rejects with that text`() {
    val done = incoming().run(CallEvent.GateAnswered(GateAnswer.Final(Verdict.Reject("Busy"))) to env(80))
    assertEquals(SessionPhase.Rejecting("Busy"), done.session.phase)
    assertTrue(CallEffect.Reject("Busy") in done.effects)
  }

  @Test
  fun `the end screen stays as long as the reference keeps it, and the gate is released once`() {
    val talking = incoming().run(pass to env(100), CallEvent.TelecomActive to env(3_000)).session
    val ended = talking.on(CallEvent.TelecomDisconnected(EndCause.REMOTE), env(10_000))
    assertEquals(SessionPhase.Disconnected(EndCause.REMOTE), ended.session.phase)
    assertTrue(CallEffect.ScheduleDeadline(12_000, DeadlineKind.END_HOLD) in ended.effects)
    val outcome = (ended.effects.single { it is CallEffect.ReleaseGate } as CallEffect.ReleaseGate).outcome
    assertEquals(9_900L, outcome.ringMs)

    val again = ended.session.on(CallEvent.TelecomDisconnected(EndCause.REMOTE), env(10_100))
    assertEquals(emptyList<CallEffect>(), again.effects)
    assertEquals(listOf(CallEffect.Remove), ended.session.on(CallEvent.DeadlineReached(DeadlineKind.END_HOLD), env(12_000)).effects)
  }

  @Test
  fun `a call ended with no screen to show is removed at once`() {
    val talking = incoming().run(pass to env(100), CallEvent.TelecomActive to env(3_000)).session
    val ended = talking.on(CallEvent.TelecomDisconnected(EndCause.LOCAL), env(5_000, uiVisible = false))
    assertEquals(SessionPhase.Ended, ended.session.phase)
  }

  @Test
  fun `a call handed to the system's dialer releases the gate once and leaves`() {
    val done = incoming().run(pass to env(100), CallEvent.HandedOff(EndCause.OTHER) to env(500))
    assertEquals(SessionPhase.Ended, done.session.phase)
    assertTrue((done.effects.single { it is CallEffect.ReleaseGate } as CallEffect.ReleaseGate).outcome.handedOff)
  }

  @Test
  fun `an outgoing call waits for a SIM and is given up when none is picked in time`() {
    val started = CallSession.outgoing(nowMs = 0, choosingSim = true).session
    assertEquals(SessionPhase.Dialing, started.on(CallEvent.AccountSelected, env(1_000)).session.phase)
    val givenUp = started.on(CallEvent.DeadlineReached(DeadlineKind.SIM_CHOICE), env(SIM_CHOICE_MS))
    assertEquals(SessionPhase.Disconnecting, givenUp.session.phase)
    assertTrue(CallEffect.Disconnect in givenUp.effects)
  }

  @Test
  fun `talking — hold and back, and the end screen after the hang-up`() {
    val talking = CallSession.outgoing(nowMs = 0, choosingSim = false).session.run(CallEvent.TelecomActive to env(2_000)).session
    val held = talking.on(CallEvent.TelecomHolding, env(3_000)).session
    assertEquals(SessionPhase.Held, held.phase)
    assertEquals(SessionPhase.Active, held.on(CallEvent.TelecomActive, env(4_000)).session.phase)
    val ended = talking.on(CallEvent.TelecomDisconnected(EndCause.LOCAL), env(5_000))
    assertTrue(CallEffect.ScheduleDeadline(5_200, DeadlineKind.END_HOLD) in ended.effects)
  }

  @Test
  fun `a call that comes while another is talked on plays the call-waiting tone, unless it is silenced`() {
    assertEquals(SessionPhase.Ringing(RingSound.CALL_WAITING), incoming().on(pass, env(100, otherCallTalking = true)).session.phase)
    val silent = normal.copy(silentRingingRequested = true)
    assertEquals(SessionPhase.Silent(suppressedByDnd = false), incoming().on(pass, env(100, silent, otherCallTalking = true)).session.phase)
  }

  @Test
  fun `a ringing call put on hold or ending stops its sound`() {
    val ringing = incoming().run(pass to env(100)).session
    assertEquals(Transition(ringing.copy(phase = SessionPhase.Held), listOf(CallEffect.StopSound)), ringing.on(CallEvent.TelecomHolding, env(200)))
    assertEquals(listOf(CallEffect.StopSound), ringing.on(CallEvent.TelecomDisconnecting, env(200)).effects)
  }

  @Test
  fun `a call handed over mid-conversation starts talking, with no gate and no sound`() {
    val started = CallSession.ongoing()
    assertEquals(SessionPhase.Active, started.session.phase)
    assertEquals(SessionPhase.Held, started.session.on(CallEvent.TelecomHolding, env(100)).session.phase)
    assertEquals(emptyList<CallEffect>(), started.effects)
  }
}
