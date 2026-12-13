package io.github.frozik.smartdialer.core.phone

import android.content.Context
import android.content.SharedPreferences
import android.os.SystemClock
import android.provider.Settings
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.flow.flowOn

private const val FILE = "emergency_marks"
private const val AT_WALL = "at_wall_ms"
private const val AT_ELAPSED = "at_elapsed_ms"
private const val BOOT = "boot_count"
private const val SOURCE = "source"

/** Telecom tells of every outgoing call, the dialer's own too: within this, it is the dialer's call told back. */
private const val OWN_CALL_ECHO_MS = 10_000L

/** Where the dialer learnt that an emergency call was placed. */
enum class MarkSource {
  /** The dialer's own «Call». */
  DIALER,

  /** Another way: the lock screen's emergency keypad, an assistant, a car. */
  ELSEWHERE,
}

/** The last emergency call placed: the wall time, and the boot it happened in with the time since that boot. */
data class EmergencyMark(val atWallMs: Long, val atElapsedMs: Long, val bootCount: Int, val source: MarkSource)

/**
 * The last emergency call, in device-protected storage: written before the first unlock too, and
 * kept through the process's death. Only the last one counts, so a new mark replaces the old.
 */
class EmergencyMarks(private val context: Context) {
  private val preferences by lazy { context.createDeviceProtectedStorageContext().getSharedPreferences(FILE, Context.MODE_PRIVATE) }

  /** Written at once, before the call is placed: a process killed right after still has it. */
  fun record(source: MarkSource) {
    if (source == MarkSource.ELSEWHERE && read()?.let { it.source == MarkSource.DIALER && SystemClock.elapsedRealtime() - it.atElapsedMs in 0..OWN_CALL_ECHO_MS } == true) return
    val stored =
      preferences
        .edit()
        .putLong(AT_WALL, System.currentTimeMillis())
        .putLong(AT_ELAPSED, SystemClock.elapsedRealtime())
        .putInt(BOOT, Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, 0))
        .putString(SOURCE, source.name)
        .commit()
    check(stored) { "the emergency mark was not written" }
  }

  /** The last mark as stored; reads the disk. */
  fun read(): EmergencyMark? = markOf(preferences)

  /** The last mark, then each new one; read off the main thread. */
  val last: Flow<EmergencyMark?> =
    callbackFlow {
      val listener = SharedPreferences.OnSharedPreferenceChangeListener { stored, _ -> trySend(markOf(stored)) }
      preferences.registerOnSharedPreferenceChangeListener(listener)
      send(markOf(preferences))
      awaitClose { preferences.unregisterOnSharedPreferenceChangeListener(listener) }
    }.flowOn(Dispatchers.IO)

  private fun markOf(stored: SharedPreferences): EmergencyMark? {
    if (!stored.contains(AT_WALL)) return null
    return EmergencyMark(
      atWallMs = stored.getLong(AT_WALL, 0),
      atElapsedMs = stored.getLong(AT_ELAPSED, 0),
      bootCount = stored.getInt(BOOT, 0),
      source = MarkSource.entries.firstOrNull { it.name == stored.getString(SOURCE, null) } ?: MarkSource.ELSEWHERE,
    )
  }
}
