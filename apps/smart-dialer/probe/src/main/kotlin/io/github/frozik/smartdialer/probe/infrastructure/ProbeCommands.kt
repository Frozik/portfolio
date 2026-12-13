package io.github.frozik.smartdialer.probe.infrastructure

import android.content.BroadcastReceiver
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.os.UserManager
import android.provider.MediaStore
import io.github.frozik.smartdialer.probe.domain.JsonLine

private const val ACTION_STATUS = "io.github.frozik.smartdialer.probe.STATUS"
private const val ACTION_EXPORT = "io.github.frozik.smartdialer.probe.EXPORT"
private const val EXPORT_FOLDER = "Download/name-probe/"
private const val JSON_LINES = "application/jsonl"

/**
 * `adb shell am broadcast -n <pkg>/.infrastructure.ProbeCommands -a <action>`: STATUS answers what
 * the journal holds, EXPORT copies it to Download/name-probe/ for a phone whose `run-as` is closed.
 * Both first add the call-log rows still pending.
 */
class ProbeCommands : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val result = goAsync()
    val probe = Probe.of(context)
    ProbeWorker.handler.post {
      probe.reconciliation.run()
      val answer =
        when (intent.action) {
          ACTION_STATUS -> status(context, probe.journal)
          ACTION_EXPORT -> export(context, probe.journal)
          else -> mapOf("error" to "unknown action ${intent.action}")
        }
      result.resultData = JsonLine.encode(answer)
      result.finish()
    }
  }

  private fun status(context: Context, journal: ProbeJournal): Map<String, Any> {
    val lines = journal.files.flatMap { it.readLines() }
    return mapOf(
      "files" to journal.files.size,
      "headers" to lines.count { "\"kind\":\"header\"" in it },
      "added" to lines.count { "\"event\":\"added\"" in it },
      "rows" to lines.count { "\"event\":\"row\"" in it },
      "unlocked" to context.getSystemService(UserManager::class.java).isUserUnlocked,
    )
  }

  private fun export(context: Context, journal: ProbeJournal): Map<String, Any> {
    if (!context.getSystemService(UserManager::class.java).isUserUnlocked) return mapOf("error" to "locked: unlock the phone once first")
    val resolver = context.contentResolver
    val downloads = MediaStore.Downloads.EXTERNAL_CONTENT_URI
    journal.files.forEach { file ->
      resolver.delete(
        downloads,
        "${MediaStore.MediaColumns.RELATIVE_PATH} = ? AND ${MediaStore.MediaColumns.DISPLAY_NAME} = ?",
        arrayOf(EXPORT_FOLDER, file.name),
      )
      val values =
        ContentValues().apply {
          put(MediaStore.MediaColumns.DISPLAY_NAME, file.name)
          put(MediaStore.MediaColumns.MIME_TYPE, JSON_LINES)
          put(MediaStore.MediaColumns.RELATIVE_PATH, EXPORT_FOLDER)
        }
      val target = resolver.insert(downloads, values) ?: return mapOf("error" to "MediaStore refused ${file.name}")
      resolver.openOutputStream(target)?.use { output -> file.inputStream().use { it.copyTo(output) } }
    }
    return mapOf("exported" to journal.files.size, "folder" to EXPORT_FOLDER)
  }
}
