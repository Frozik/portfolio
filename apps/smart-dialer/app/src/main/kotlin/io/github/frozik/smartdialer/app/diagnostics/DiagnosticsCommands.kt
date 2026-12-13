package io.github.frozik.smartdialer.app.diagnostics

import android.content.BroadcastReceiver
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.database.SQLException
import android.os.UserManager
import android.provider.MediaStore
import io.github.frozik.smartdialer.app.SmartDialerApplication
import org.json.JSONObject
import java.io.IOException
import java.time.LocalDate
import java.util.concurrent.Executors

private const val ACTION_STATUS = "io.github.frozik.smartdialer.diagnostics.STATUS"
private const val ACTION_EXPORT = "io.github.frozik.smartdialer.diagnostics.EXPORT"
private const val EXPORT_FOLDER = "Download/smart-dialer/"
private const val JSON_LINES = "application/jsonl"

private val reader = Executors.newSingleThreadExecutor()

/**
 * `adb shell am broadcast -n <pkg>/.app.diagnostics.DiagnosticsCommands -a <action>`: STATUS counts
 * the diagnostics' events by kind, EXPORT copies them to Download/smart-dialer/ for a phone whose
 * `run-as` is closed. Only the shell — a sender holding DUMP — reaches it, until the diagnostics
 * screen does the same for the user.
 */
class DiagnosticsCommands : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val result = goAsync()
    val diagnostics = (context.applicationContext as SmartDialerApplication).graph.diagnostics
    reader.execute {
      try {
        result.resultData = answer(context, intent.action, diagnostics.export()).toString()
      } catch (failed: SQLException) {
        result.resultData = failure(failed)
      } catch (failed: IOException) {
        result.resultData = failure(failed)
      } catch (failed: IllegalStateException) {
        result.resultData = failure(failed)
      } catch (failed: SecurityException) {
        result.resultData = failure(failed)
      } finally {
        result.finish()
      }
    }
  }

  /** A failed command answers with its error: thrown on this thread during a call, it would end the call. */
  private fun failure(failed: Exception) = JSONObject().put("error", failed.toString()).toString()

  private fun answer(context: Context, action: String?, lines: List<String>): JSONObject = when (action) {
    ACTION_STATUS -> JSONObject(lines.groupingBy { JSONObject(it).getString("kind") }.eachCount())
    ACTION_EXPORT -> export(context, lines)
    else -> JSONObject().put("error", "unknown action $action")
  }

  private fun export(context: Context, lines: List<String>): JSONObject {
    if (!context.getSystemService(UserManager::class.java).isUserUnlocked) return JSONObject().put("error", "locked: unlock the phone once first")
    val name = "diagnostics-${LocalDate.now()}.jsonl"
    val resolver = context.contentResolver
    val downloads = MediaStore.Downloads.EXTERNAL_CONTENT_URI
    resolver.delete(downloads, "${MediaStore.MediaColumns.RELATIVE_PATH} = ? AND ${MediaStore.MediaColumns.DISPLAY_NAME} = ?", arrayOf(EXPORT_FOLDER, name))
    val values =
      ContentValues().apply {
        put(MediaStore.MediaColumns.DISPLAY_NAME, name)
        put(MediaStore.MediaColumns.MIME_TYPE, JSON_LINES)
        put(MediaStore.MediaColumns.RELATIVE_PATH, EXPORT_FOLDER)
      }
    val target = resolver.insert(downloads, values) ?: return JSONObject().put("error", "MediaStore refused $name")
    resolver.openOutputStream(target)?.use { output -> output.write(lines.joinToString("\n", postfix = "\n").toByteArray()) }
    return JSONObject().put("exported", lines.size).put("file", EXPORT_FOLDER + name)
  }
}
