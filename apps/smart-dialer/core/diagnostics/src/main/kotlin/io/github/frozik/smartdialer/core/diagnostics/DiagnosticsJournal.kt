package io.github.frozik.smartdialer.core.diagnostics

import io.github.frozik.smartdialer.core.database.SchemaSet
import org.json.JSONObject
import java.util.concurrent.Executor

/** Events older than this are forgotten: enough for a week of calls and its export. */
private const val RETENTION_MS = 14L * 24 * 60 * 60 * 1000

/** The diagnostics' tables in the shared database. */
val DiagnosticsSchema = SchemaSet("core.diagnostics", DiagnosticsDatabase.Schema)

/**
 * The app's journal of what it noticed about itself. Fields are flat — numbers, flags, short words —
 * and never carry a phone number or a name. Writes happen on [writer], so a caller on the main
 * thread — a call's own path — never waits for the disk.
 */
class DiagnosticsJournal(private val queries: () -> DiagnosticsQueries, private val wallMs: () -> Long, private val writer: Executor) {
  private var pruned = false

  fun record(kind: String, fields: Map<String, Any>) {
    val at = wallMs()
    val encoded = JSONObject(fields).toString()
    writer.execute {
      val journal = queries()
      if (!pruned) {
        journal.forgetBefore(at - RETENTION_MS)
        pruned = true
      }
      journal.add(at, kind, encoded)
    }
  }

  /** Writes on the caller's thread: for a process about to die, when the writer would never get to it. */
  fun recordNow(kind: String, fields: Map<String, Any>) {
    queries().add(wallMs(), kind, JSONObject(fields).toString())
  }

  /** Every event as a JSON line, oldest first; reads the disk. */
  fun export(): List<String> = queries().all().executeAsList().map { event ->
    JSONObject(event.fields).put("at", event.at_ms).put("kind", event.kind).toString()
  }
}
