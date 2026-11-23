package io.github.frozik.callsfilter.screening.adapters.android

import io.github.frozik.callsfilter.screening.application.RuntimeState

private const val PAUSED_UNTIL = "paused-until"
private const val PLACE_PREFIX = "at-place:"
private const val RETENTION_DAYS = "retention-days"

/** Until the app says otherwise: what the app's own default keeps too. */
private const val DEFAULT_RETENTION_DAYS = 90

/** The pause, the places and the journal's term: facts of this phone only, owned by the service. */
class SettingsRuntimeState(private val settings: SettingsTable) : RuntimeState {

  override fun pausedUntilEpochMs(): Long? = settings.long(PAUSED_UNTIL)?.takeIf { it > 0L }

  fun setPausedUntil(epochMs: Long?) {
    settings.putLong(PAUSED_UNTIL, epochMs)
  }

  /** How many days the journal of screened calls is kept, as the app's setting says. */
  fun retentionDays(): Int = settings.text(RETENTION_DAYS)?.toIntOrNull() ?: DEFAULT_RETENTION_DAYS

  fun setRetentionDays(days: Int) {
    settings.putText(RETENTION_DAYS, days.toString())
  }

  override fun atPlace(placeId: String): Boolean? = settings.text(PLACE_PREFIX + placeId)?.toBooleanStrictOrNull()

  /** The places a geofence has said something about. */
  fun knownPlaces(): Set<String> = settings.keys(PLACE_PREFIX).map { it.removePrefix(PLACE_PREFIX) }.toSet()

  /** What a geofence said about a place; `null` forgets it, so the place stops counting. */
  fun setAtPlace(placeId: String, inside: Boolean?) {
    settings.putText(PLACE_PREFIX + placeId, inside?.toString())
  }
}
