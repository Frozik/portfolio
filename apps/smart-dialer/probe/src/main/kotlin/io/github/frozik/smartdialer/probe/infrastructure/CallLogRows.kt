package io.github.frozik.smartdialer.probe.infrastructure

import android.content.Context
import android.database.Cursor
import android.provider.CallLog

/** Telecom stamps the row with the call's creation time; a row a moment off is still the call's. */
private const val ROW_WINDOW_MS = 2_000L

/** The call-log row of the call created at [created], every column as text, or null while the system has not written it. */
internal fun callLogRow(context: Context, created: Long): Map<String, String?>? {
  val cursor =
    context.contentResolver.query(
      CallLog.Calls.CONTENT_URI,
      null,
      "${CallLog.Calls.DATE} BETWEEN ? AND ?",
      arrayOf((created - ROW_WINDOW_MS).toString(), (created + ROW_WINDOW_MS).toString()),
      null,
    ) ?: return null
  return cursor.use { rows ->
    val all = generateSequence { if (rows.moveToNext()) rows.toMap() else null }.toList()
    all.minByOrNull { row -> kotlin.math.abs((row[CallLog.Calls.DATE]?.toLongOrNull() ?: Long.MAX_VALUE) - created) }
  }
}

private fun Cursor.toMap(): Map<String, String?> = columnNames.indices
  .filter { getType(it) != Cursor.FIELD_TYPE_BLOB }
  .associate { getColumnName(it) to getString(it) }
