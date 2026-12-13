package io.github.frozik.smartdialer.feature.call.domain

/** The gate's budget to gather what it decides by; past it the call rings. */
const val GATE_BUDGET_MS = 300L

/** How long Telecom waits for the user to pick a SIM before the call is given up. */
const val SIM_CHOICE_MS = 60_000L

sealed interface SessionPhase {
  data object Deciding : SessionPhase

  data class Delayed(val deadlineMs: Long, val reason: DelayReason) : SessionPhase

  data class Ringing(val sound: RingSound) : SessionPhase

  /** Rings without a sound; with Do Not Disturb suppressing it, without the full screen and the heads-up too. */
  data class Silent(val suppressedByDnd: Boolean) : SessionPhase

  data class Rejecting(val reply: String?) : SessionPhase

  data class AwaitingSim(val deadlineMs: Long) : SessionPhase

  data object Dialing : SessionPhase

  data object Active : SessionPhase

  data object Held : SessionPhase

  data object Disconnecting : SessionPhase

  data class Disconnected(val cause: EndCause) : SessionPhase

  data object Ended : SessionPhase
}

sealed interface CallEvent {
  data class GateAnswered(val answer: GateAnswer) : CallEvent

  data object GateTimedOut : CallEvent

  data class DeadlineReached(val kind: DeadlineKind) : CallEvent

  /** The user tapped the «checking» strip, or dialled while the call waited: show it now. */
  data object RevealedByUser : CallEvent

  /** The «checking» strip is on screen: the user can see the call. */
  data object StripShown : CallEvent

  /** A volume key or the power key asked the ringing to stop. */
  data object SilenceRinger : CallEvent

  /** Do Not Disturb or the ringer switch changed while the call rings. */
  data class RingContextChanged(val context: RingContext) : CallEvent

  data object AccountSelected : CallEvent

  data object SimChoiceCancelled : CallEvent

  data object TelecomActive : CallEvent

  data object TelecomHolding : CallEvent

  data object TelecomDisconnecting : CallEvent

  data class TelecomDisconnected(val cause: EndCause) : CallEvent

  /** Telecom is unbinding the dialer while this call lives: the system's dialer takes it over. */
  data class HandedOff(val cause: EndCause) : CallEvent

  /** «Call ended» leaves early: the screen went away, another call is shown, or the user moved on. */
  data object EndScreenGone : CallEvent
}

sealed interface CallEffect {
  data class ScheduleDeadline(val atMs: Long, val kind: DeadlineKind) : CallEffect

  data class CancelDeadline(val kind: DeadlineKind) : CallEffect

  data object ReleaseWakeLock : CallEffect

  /** Ask the gate again without the name: it decides from what it already gathered. */
  data object DecideWithoutName : CallEffect

  data class Ring(val sound: RingSound) : CallEffect

  data class RingSilently(val suppressedByDnd: Boolean) : CallEffect

  data object StopSound : CallEffect

  data class Reject(val reply: String?) : CallEffect

  data object Disconnect : CallEffect

  /** A volume key while the filter still checks an unseen call: a journal line, never a silenced call. */
  data object NoteVolumeWhileChecking : CallEffect

  data class ReleaseGate(val outcome: CallOutcome) : CallEffect

  data object Remove : CallEffect
}

/**
 * What the phone is like at the moment of an event: the time (`elapsedRealtime`), the ringing's
 * context, the screen, and whether another call is being talked on.
 */
data class CallEnvironment(val nowMs: Long, val ring: RingContext, val uiVisible: Boolean, val primary: Boolean, val otherCallTalking: Boolean = false)

data class Transition(val session: CallSession, val effects: List<CallEffect>)

/**
 * One call's life as a pure function of events: Telecom's, the filter gate's, the deadlines' and
 * the user's. Effects are what the adapters do; time comes in with each event, so the rules run on
 * virtual time in tests.
 */
data class CallSession(
  val phase: SessionPhase,
  val ringingSinceMs: Long? = null,
  val silencedByUser: Boolean = false,
  val visible: Boolean = false,
  val hfpRang: Boolean = false,
  val answeredWhileDelayed: Boolean = false,
  val released: Boolean = false,
) {
  fun on(event: CallEvent, env: CallEnvironment): Transition {
    val overdue = phase is SessionPhase.Delayed && env.nowMs >= phase.deadlineMs && event != CallEvent.DeadlineReached(DeadlineKind.DELAY)
    if (overdue) {
      val caughtUp = handle(CallEvent.DeadlineReached(DeadlineKind.DELAY), env)
      val next = caughtUp.session.handle(event, env)
      return Transition(next.session, caughtUp.effects + next.effects)
    }
    return handle(event, env)
  }

  private fun handle(event: CallEvent, env: CallEnvironment): Transition = when (event) {
    is CallEvent.HandedOff -> if (phase is SessionPhase.Disconnected || phase == SessionPhase.Ended) stay() else handOff(event.cause, env)

    is CallEvent.TelecomDisconnected -> disconnected(event.cause, env)

    else ->
      when (phase) {
        SessionPhase.Deciding, is SessionPhase.Delayed -> checking(event, env)
        is SessionPhase.Ringing, is SessionPhase.Silent -> ringing(event, env)
        is SessionPhase.AwaitingSim -> awaitingSim(event)
        SessionPhase.Dialing -> if (event == CallEvent.TelecomActive) to(SessionPhase.Active) else stay()
        SessionPhase.Active, SessionPhase.Held, SessionPhase.Disconnecting -> talking(event)
        is SessionPhase.Disconnected -> ending(event)
        is SessionPhase.Rejecting, SessionPhase.Ended -> stay()
      }
  }

  private fun checking(event: CallEvent, env: CallEnvironment): Transition {
    val waiting = phase as? SessionPhase.Delayed
    val leave = listOf(CallEffect.CancelDeadline(if (waiting == null) DeadlineKind.GATE else DeadlineKind.DELAY), CallEffect.ReleaseWakeLock)
    return when (event) {
      is CallEvent.GateAnswered ->
        when (val answer = event.answer) {
          is GateAnswer.Final -> decided(answer.verdict, env, leave)

          is GateAnswer.AwaitName ->
            Transition(
              copy(phase = SessionPhase.Delayed(answer.deadlineMs, answer.reason)),
              listOf(CallEffect.CancelDeadline(DeadlineKind.GATE), CallEffect.ScheduleDeadline(answer.deadlineMs, DeadlineKind.DELAY)),
            )
        }

      CallEvent.GateTimedOut -> if (waiting == null) decided(Verdict.Pass, env, leave) else stay()

      is CallEvent.DeadlineReached -> if (waiting != null && event.kind == DeadlineKind.DELAY) decideAgain(env) else stay()

      CallEvent.RevealedByUser -> copy(silencedByUser = true, visible = true).decideAgain(env)

      CallEvent.StripShown -> Transition(copy(visible = true), emptyList())

      CallEvent.SilenceRinger -> if (visible) Transition(copy(silencedByUser = true), emptyList()) else Transition(this, listOf(CallEffect.NoteVolumeWhileChecking))

      CallEvent.TelecomActive -> Transition(copy(phase = SessionPhase.Active, answeredWhileDelayed = waiting != null), leave)

      else -> stay()
    }
  }

  private fun decideAgain(env: CallEnvironment): Transition = Transition(
    copy(phase = SessionPhase.Deciding),
    listOf(
      CallEffect.CancelDeadline(DeadlineKind.DELAY),
      CallEffect.ScheduleDeadline(env.nowMs + GATE_BUDGET_MS, DeadlineKind.GATE),
      CallEffect.DecideWithoutName,
    ),
  )

  private fun decided(verdict: Verdict, env: CallEnvironment, leave: List<CallEffect>): Transition = when (verdict) {
    is Verdict.Reject -> Transition(copy(phase = SessionPhase.Rejecting(verdict.reply)), leave + CallEffect.Reject(verdict.reply))
    Verdict.Silence -> sounding(SessionPhase.Silent(suppressedByDnd = false), env, leave)
    Verdict.Pass -> sounding(ringPhaseFor(env.ring, silencedByUser, env.otherCallTalking), env, leave)
  }

  private fun sounding(next: SessionPhase, env: CallEnvironment, before: List<CallEffect>): Transition =
    Transition(copy(phase = next, ringingSinceMs = ringingSinceMs ?: env.nowMs), before + soundEffectOf(next))

  private fun ringing(event: CallEvent, env: CallEnvironment): Transition = when (event) {
    is CallEvent.GateAnswered -> lateAnswer(event.answer, env)

    CallEvent.SilenceRinger ->
      if (phase is SessionPhase.Ringing) {
        Transition(copy(phase = SessionPhase.Silent(suppressedByDnd = false), silencedByUser = true), listOf(CallEffect.RingSilently(suppressedByDnd = false)))
      } else {
        stay()
      }

    is CallEvent.RingContextChanged -> quieter(ringPhaseFor(event.context, silencedByUser, env.otherCallTalking))

    CallEvent.TelecomActive -> Transition(copy(phase = SessionPhase.Active), listOf(CallEffect.StopSound))

    CallEvent.TelecomHolding -> Transition(copy(phase = SessionPhase.Held), listOf(CallEffect.StopSound))

    CallEvent.TelecomDisconnecting -> Transition(copy(phase = SessionPhase.Disconnecting), listOf(CallEffect.StopSound))

    else -> stay()
  }

  /** The gate answers late only ever quieter; what it says is applied as it is. */
  private fun lateAnswer(answer: GateAnswer, env: CallEnvironment): Transition = when (answer) {
    is GateAnswer.AwaitName -> stay()

    is GateAnswer.Final ->
      when (val verdict = answer.verdict) {
        Verdict.Pass -> stay()
        Verdict.Silence -> quieter(SessionPhase.Silent(suppressedByDnd = false))
        is Verdict.Reject -> decided(verdict, env, listOf(CallEffect.StopSound))
      }
  }

  private fun quieter(next: SessionPhase): Transition = if (loudnessOf(next) < loudnessOf(phase)) Transition(copy(phase = next), listOf(soundEffectOf(next))) else stay()

  companion object {
    /** An incoming call Telecom just added: silent until the gate answers, the gate's budget running. */
    fun incoming(nowMs: Long, hfpConnected: Boolean): Transition = Transition(
      CallSession(SessionPhase.Deciding, visible = hfpConnected, hfpRang = hfpConnected),
      listOf(CallEffect.ScheduleDeadline(nowMs + GATE_BUDGET_MS, DeadlineKind.GATE)),
    )

    /** A call Telecom hands over already past ringing — a conference, a call held when the dialer took the role. */
    fun ongoing(): Transition = Transition(CallSession(SessionPhase.Active), emptyList())

    /** An outgoing call: waiting for the user's SIM, or already dialling. */
    fun outgoing(nowMs: Long, choosingSim: Boolean): Transition = if (choosingSim) {
      Transition(CallSession(SessionPhase.AwaitingSim(nowMs + SIM_CHOICE_MS)), listOf(CallEffect.ScheduleDeadline(nowMs + SIM_CHOICE_MS, DeadlineKind.SIM_CHOICE)))
    } else {
      Transition(CallSession(SessionPhase.Dialing), emptyList())
    }
  }
}
