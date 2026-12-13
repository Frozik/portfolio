package io.github.frozik.smartdialer.app.calls

import android.content.ContentValues
import android.content.Context
import android.provider.CallLog.Calls
import android.util.Log
import io.github.frozik.smartdialer.feature.calllog.application.MissedCallsAlert
import io.github.frozik.smartdialer.feature.screening.application.OneRing
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private const val LOG_TAG = "SmartDialerOneRing"

/** Telecom writes the call's row a moment after the call ends: looked for this many times, this far apart. */
private const val TRIES = 10
private const val TRY_EVERY_MS = 500L

/**
 * «One ring» in the log: the call is marked seen and read, so it is no missed call — no
 * notification, no unseen count — and the missed-call notification is read again without it.
 */
class OneRingQuiet(private val context: Context, private val missed: () -> MissedCallsAlert, private val enabled: () -> Boolean, private val scope: CoroutineScope) : OneRing {
  override fun on(): Boolean = enabled()

  override fun quiet(createdWallMs: Long) {
    scope.launch(Dispatchers.IO) {
      repeat(TRIES) {
        if (markSeen(createdWallMs) > 0) {
          missed().refresh()
          return@launch
        }
        delay(TRY_EVERY_MS)
      }
    }
  }

  private fun markSeen(createdWallMs: Long): Int = try {
    val seen = ContentValues().apply {
      put(Calls.NEW, 0)
      put(Calls.IS_READ, 1)
    }
    context.contentResolver.update(Calls.CONTENT_URI, seen, "${Calls.DATE} = ? AND ${Calls.TYPE} = ?", arrayOf(createdWallMs.toString(), Calls.MISSED_TYPE.toString()))
  } catch (refused: SecurityException) {
    Log.w(LOG_TAG, "the log is closed to the dialer", refused)
    0
  }
}
