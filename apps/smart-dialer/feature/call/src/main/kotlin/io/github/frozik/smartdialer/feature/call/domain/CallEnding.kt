package io.github.frozik.smartdialer.feature.call.domain

internal fun CallSession.ending(event: CallEvent): Transition = when (event) {
  CallEvent.EndScreenGone -> Transition(copy(phase = SessionPhase.Ended), listOf(CallEffect.CancelDeadline(DeadlineKind.END_HOLD), CallEffect.Remove))
  is CallEvent.DeadlineReached -> if (event.kind == DeadlineKind.END_HOLD) Transition(copy(phase = SessionPhase.Ended), listOf(CallEffect.Remove)) else stay()
  else -> stay()
}

internal fun CallSession.disconnected(cause: EndCause, env: CallEnvironment): Transition {
  if (phase is SessionPhase.Disconnected || phase == SessionPhase.Ended) return stay()
  val checking = phase == SessionPhase.Deciding || phase is SessionPhase.Delayed
  val before =
    buildList {
      if (checking) {
        add(CallEffect.CancelDeadline(if (phase is SessionPhase.Delayed) DeadlineKind.DELAY else DeadlineKind.GATE))
        add(CallEffect.ReleaseWakeLock)
      }
      if (phase is SessionPhase.AwaitingSim) add(CallEffect.CancelDeadline(DeadlineKind.SIM_CHOICE))
      if (phase is SessionPhase.Ringing || phase is SessionPhase.Silent) add(CallEffect.StopSound)
      add(CallEffect.ReleaseGate(outcome(cause, env, handedOff = false)))
    }
  val endScreen = env.uiVisible && env.primary
  val holdMs = if (checking || phase is SessionPhase.Rejecting || !endScreen) 0 else DisconnectHold.of(cause)
  val released = copy(phase = SessionPhase.Disconnected(cause), released = true)
  return if (holdMs == 0L) {
    Transition(released.copy(phase = SessionPhase.Ended), before + CallEffect.Remove)
  } else {
    Transition(released, before + CallEffect.ScheduleDeadline(env.nowMs + holdMs, DeadlineKind.END_HOLD))
  }
}

internal fun CallSession.handOff(cause: EndCause, env: CallEnvironment): Transition {
  val before = if (phase == SessionPhase.Deciding || phase is SessionPhase.Delayed) listOf(CallEffect.ReleaseWakeLock) else emptyList()
  val sound = if (phase is SessionPhase.Ringing || phase is SessionPhase.Silent) listOf(CallEffect.StopSound) else emptyList()
  val release = if (released) emptyList() else listOf(CallEffect.ReleaseGate(outcome(cause, env, handedOff = true)))
  return Transition(copy(phase = SessionPhase.Ended, released = true), before + sound + release + CallEffect.Remove)
}

private fun CallSession.outcome(cause: EndCause, env: CallEnvironment, handedOff: Boolean) = CallOutcome(
  ringMs = ringingSinceMs?.let { env.nowMs - it },
  hfpRang = hfpRang,
  answeredWhileDelayed = answeredWhileDelayed,
  cause = cause,
  handedOff = handedOff,
)

internal fun CallSession.to(next: SessionPhase) = Transition(copy(phase = next), emptyList())

internal fun CallSession.stay() = Transition(this, emptyList())
