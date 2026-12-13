package io.github.frozik.smartdialer.feature.call.application

import io.github.frozik.smartdialer.feature.call.domain.CallEffect
import io.github.frozik.smartdialer.feature.call.domain.CallEvent
import io.github.frozik.smartdialer.feature.call.domain.DeadlineKind

/** The wakelock outlives the deadline by this much, so the deadline fires while the processor is still awake. */
internal const val WAKE_MARGIN_MS = 500L

private val AWAKE_DEADLINES = setOf(DeadlineKind.GATE, DeadlineKind.DELAY)

/** Carries a session's effects out through the ports; what they raise goes back to the sessions as events. */
internal class CallEffects(private val ports: CallPorts, private val raise: (String, CallEvent) -> Unit, private val forget: (String) -> Unit) {
  fun run(id: String, telecom: TelecomCall, effects: List<CallEffect>) = effects.forEach { effect ->
    when (effect) {
      is CallEffect.ScheduleDeadline -> schedule(id, effect)
      is CallEffect.CancelDeadline -> ports.timer.cancel(id, effect.kind)
      CallEffect.ReleaseWakeLock -> ports.wake.release(id)
      CallEffect.DecideWithoutName -> raise(id, CallEvent.GateAnswered(ports.gate.decideWithoutName(id)))
      is CallEffect.Ring -> ports.sound.ring(id, effect.sound)
      is CallEffect.RingSilently, CallEffect.StopSound -> ports.sound.stop(id)
      is CallEffect.Reject -> telecom.reject(effect.reply)
      CallEffect.Disconnect -> telecom.disconnect()
      CallEffect.NoteVolumeWhileChecking -> ports.notes.volumeWhileChecking(id)
      is CallEffect.ReleaseGate -> ports.gate.release(id, effect.outcome)
      CallEffect.Remove -> remove(id)
    }
  }

  private fun schedule(id: String, effect: CallEffect.ScheduleDeadline) {
    val event = if (effect.kind == DeadlineKind.GATE) CallEvent.GateTimedOut else CallEvent.DeadlineReached(effect.kind)
    ports.timer.schedule(id, effect.atMs, effect.kind) { raise(id, event) }
    if (effect.kind in AWAKE_DEADLINES) ports.wake.hold(id, effect.atMs - ports.clock.elapsedMs() + WAKE_MARGIN_MS)
  }

  private fun remove(id: String) {
    forget(id)
    DeadlineKind.entries.forEach { ports.timer.cancel(id, it) }
    ports.wake.release(id)
    ports.sound.release(id)
  }
}
