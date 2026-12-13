package io.github.frozik.smartdialer.feature.call.domain

/** The table from «deciding» to ringing: the first row that holds decides. */
internal fun ringPhaseFor(ring: RingContext, silencedByUser: Boolean, otherCallTalking: Boolean): SessionPhase = when {
  silencedByUser || ring.silentRingingRequested -> SessionPhase.Silent(suppressedByDnd = false)
  ring.suppressedByDnd -> SessionPhase.Silent(suppressedByDnd = true)
  otherCallTalking -> SessionPhase.Ringing(RingSound.CALL_WAITING)
  ring.dndMutesCalls -> SessionPhase.Ringing(RingSound.MODE_C)
  ring.ringerMode == RingerMode.SILENT -> SessionPhase.Ringing(RingSound.QUIET)
  ring.ringerMode == RingerMode.VIBRATE -> SessionPhase.Ringing(RingSound.VIBRATE)
  else -> SessionPhase.Ringing(RingSound.SOUND)
}

internal fun soundEffectOf(next: SessionPhase): CallEffect = when (next) {
  is SessionPhase.Silent -> CallEffect.RingSilently(next.suppressedByDnd)
  is SessionPhase.Ringing -> CallEffect.Ring(next.sound)
  else -> CallEffect.StopSound
}

internal fun loudnessOf(of: SessionPhase): Int = when (of) {
  is SessionPhase.Ringing -> RingSound.entries.size - of.sound.ordinal
  else -> 0
}
