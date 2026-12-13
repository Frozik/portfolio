package io.github.frozik.smartdialer.feature.call.domain

internal fun CallSession.awaitingSim(event: CallEvent): Transition = when (event) {
  CallEvent.AccountSelected -> Transition(copy(phase = SessionPhase.Dialing), listOf(CallEffect.CancelDeadline(DeadlineKind.SIM_CHOICE)))

  CallEvent.SimChoiceCancelled -> Transition(copy(phase = SessionPhase.Disconnecting), listOf(CallEffect.CancelDeadline(DeadlineKind.SIM_CHOICE), CallEffect.Disconnect))

  is CallEvent.DeadlineReached ->
    if (event.kind == DeadlineKind.SIM_CHOICE) Transition(copy(phase = SessionPhase.Disconnecting), listOf(CallEffect.Disconnect)) else stay()

  else -> stay()
}

internal fun CallSession.talking(event: CallEvent): Transition = when (event) {
  CallEvent.TelecomHolding -> if (phase == SessionPhase.Active) to(SessionPhase.Held) else stay()
  CallEvent.TelecomActive -> if (phase == SessionPhase.Held) to(SessionPhase.Active) else stay()
  CallEvent.TelecomDisconnecting -> if (phase != SessionPhase.Disconnecting) to(SessionPhase.Disconnecting) else stay()
  else -> stay()
}
