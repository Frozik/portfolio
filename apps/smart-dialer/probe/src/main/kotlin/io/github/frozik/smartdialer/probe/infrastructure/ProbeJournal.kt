package io.github.frozik.smartdialer.probe.infrastructure

import android.content.Context
import android.os.Build
import android.os.SystemClock
import android.telecom.TelecomManager
import io.github.frozik.smartdialer.probe.domain.JsonLine
import java.io.File
import java.time.LocalDate

private const val FORMAT_VERSION = 1
private const val FILE_PREFIX = "name-probe-"
private const val FILE_SUFFIX = ".jsonl"

/**
 * The journal: a JSON Lines file a day in device-protected storage, so calls before the first
 * unlock are written too. Each file starts with a header naming the phone and its dialer.
 */
internal class ProbeJournal(private val context: Context, private val storage: Context) {
  val files: List<File>
    get() = storage.filesDir.listFiles { file -> file.name.startsWith(FILE_PREFIX) && file.name.endsWith(FILE_SUFFIX) }.orEmpty().sortedBy(File::getName)

  fun event(call: String, event: String, fields: Map<String, Any>) {
    append(
      linkedMapOf<String, Any>(
        "v" to FORMAT_VERSION,
        "kind" to "event",
        "call" to call,
        "event" to event,
        "epoch_ms" to System.currentTimeMillis(),
        "rt" to SystemClock.elapsedRealtime(),
      ) + fields,
    )
  }

  /** The days the reconciliation looks back over: a call removed just before midnight has its row after it. */
  fun recentFiles(): List<File> {
    val today = LocalDate.now()
    return listOf(today.minusDays(1), today).map(::fileOf).filter(File::exists)
  }

  private fun append(fields: Map<String, Any>) {
    val file = fileOf(LocalDate.now())
    if (!file.exists()) file.appendText(JsonLine.encode(header()) + "\n")
    file.appendText(JsonLine.encode(fields) + "\n")
  }

  private fun fileOf(day: LocalDate): File = File(storage.filesDir, "$FILE_PREFIX$day$FILE_SUFFIX")

  private fun header(): Map<String, Any> = linkedMapOf(
    "v" to FORMAT_VERSION,
    "kind" to "header",
    "epoch_ms" to System.currentTimeMillis(),
    "sdk" to Build.VERSION.SDK_INT,
    "brand" to Build.BRAND,
    "model" to Build.MODEL,
    "build" to Build.DISPLAY,
    "probe" to "B",
    "pkg" to context.packageName,
    "dialer" to (context.getSystemService(TelecomManager::class.java).defaultDialerPackage ?: "none"),
  )
}
