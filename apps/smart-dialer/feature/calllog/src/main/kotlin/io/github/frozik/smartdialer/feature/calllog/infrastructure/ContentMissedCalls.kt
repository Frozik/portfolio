package io.github.frozik.smartdialer.feature.calllog.infrastructure

import android.content.ContentValues
import android.content.Context
import android.provider.CallLog.Calls
import io.github.frozik.smartdialer.feature.calllog.application.MissedCallsStore
import io.github.frozik.smartdialer.feature.calllog.domain.CallLogEntry
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val UNSEEN_MISSED = "${Calls.TYPE} = ${Calls.MISSED_TYPE} AND ${Calls.NEW} = 1"

/** The log's unseen missed calls; marking them seen clears both `NEW` and `IS_READ`, as Google's dialer does. */
class ContentMissedCalls(private val context: Context) : MissedCallsStore {
  private val log = ContentCallLog(context)

  override suspend fun unseen(): List<CallLogEntry> = withContext(Dispatchers.IO) { log.readWhere(UNSEEN_MISSED, null) }

  override suspend fun markSeen() {
    withContext(Dispatchers.IO) {
      val seen = ContentValues().apply {
        put(Calls.NEW, 0)
        put(Calls.IS_READ, 1)
      }
      try {
        context.contentResolver.update(Calls.CONTENT_URI, seen, UNSEEN_MISSED, null)
      } catch (refused: SecurityException) {
        0
      }
    }
  }
}
