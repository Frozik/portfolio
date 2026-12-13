package io.github.frozik.smartdialer.probe.infrastructure

import android.content.Context
import android.os.UserManager
import io.github.frozik.smartdialer.probe.domain.CallLogRowTraits
import org.json.JSONException
import org.json.JSONObject

/** After this long a row that has not appeared never will: the call is written down as having none. */
private const val ROW_GIVE_UP_MS = 10 * 60_000L

private data class PendingRow(val call: String, val created: Long, val removedAt: Long)

/**
 * Adds the call-log row to every ended call that has none yet. The journal is the only memory of
 * what is pending, so a row the process did not live to read is read on the next call or command;
 * the call log is locked until the first unlock, and then nothing is read.
 */
internal class RowReconciliation(private val context: Context, private val journal: ProbeJournal, private val salt: ByteArray) {
  fun run() {
    if (!context.getSystemService(UserManager::class.java).isUserUnlocked) return
    val now = System.currentTimeMillis()
    pending().forEach { row ->
      val found = callLogRow(context, row.created)
      when {
        found != null ->
          journal.event(row.call, "row", linkedMapOf<String, Any>("found" to true, "written_after_ms" to now - row.removedAt) + CallLogRowTraits.of(found, found["number"], salt))

        now - row.removedAt > ROW_GIVE_UP_MS -> journal.event(row.call, "row", mapOf("found" to false))
      }
    }
  }

  private fun pending(): List<PendingRow> {
    val created = mutableMapOf<String, Long>()
    val removed = mutableMapOf<String, Long>()
    val withRow = mutableSetOf<String>()
    journal.recentFiles().flatMap { it.readLines() }.mapNotNull(::parse).forEach { line ->
      val call = line.optString("call")
      when (line.optString("event")) {
        "added" -> created[call] = line.getLong("created")
        "removed" -> removed[call] = line.getLong("epoch_ms")
        "row" -> withRow += call
      }
    }
    return removed.filterKeys { it !in withRow }.mapNotNull { (call, removedAt) -> created[call]?.let { PendingRow(call, it, removedAt) } }
  }

  /** A line cut short by the process dying mid-write is skipped, not fatal. */
  private fun parse(line: String): JSONObject? = try {
    JSONObject(line)
  } catch (broken: JSONException) {
    null
  }
}
