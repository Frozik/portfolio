package io.github.frozik.smartdialer.feature.screening.infrastructure

import android.content.Context
import android.net.Uri
import android.util.Log
import io.github.frozik.callfilter.domain.Ruleset
import io.github.frozik.callfilter.infrastructure.Decoded
import io.github.frozik.callfilter.infrastructure.RulesetDecoder
import io.github.frozik.smartdialer.feature.screening.application.RulesetSource
import java.io.File
import java.io.IOException

private const val LOG_TAG = "SmartDialerScreening"

/** Where Calls Filter publishes its ruleset, to apps signed with its key. */
private val EXPORT = Uri.parse("content://io.github.frozik.callsfilter.export")

/**
 * The ruleset taken from Calls Filter, kept in device-protected storage so calls are judged before
 * the first unlock too; decoded once a version. One that does not decode is no rules at all: calls ring.
 */
class ImportedRuleset(context: Context) : RulesetSource {
  private val app = context.applicationContext
  private val file = File(app.createDeviceProtectedStorageContext().filesDir, "imported-ruleset.pb")
  private var cached: Pair<Long, Ruleset?>? = null

  @Synchronized
  override fun current(): Ruleset? {
    if (!file.exists()) return null
    val stamp = file.lastModified()
    cached?.takeIf { it.first == stamp }?.let { return it.second }
    val ruleset =
      when (val decoded = RulesetDecoder.decode(file.readBytes())) {
        is Decoded.Ok -> decoded.ruleset
        is Decoded.Failed -> null.also { Log.w(LOG_TAG, "the imported ruleset does not decode: ${decoded.failure}") }
      }
    cached = stamp to ruleset
    return ruleset
  }

  /** The bytes taken, as Calls Filter published them; null with none. */
  @Synchronized
  fun bytes(): ByteArray? = file.takeIf { it.exists() }?.readBytes()

  /** Whether rules are in force: a ruleset is kept and decodes. */
  fun present(): Boolean = current() != null

  /** Copies Calls Filter's published ruleset when it changed; false when there is none to take. */
  fun refresh(): Boolean {
    val bytes =
      try {
        app.contentResolver.query(EXPORT, null, null, null, null)?.use { row -> if (row.moveToFirst()) row.getBlob(row.getColumnIndexOrThrow("bytes")) else null }
      } catch (refused: SecurityException) {
        Log.w(LOG_TAG, "Calls Filter keeps its ruleset from the dialer", refused)
        null
      } catch (gone: IllegalArgumentException) {
        Log.w(LOG_TAG, "Calls Filter publishes no ruleset", gone)
        null
      } ?: return false
    install(bytes)
    return true
  }

  /** Puts these bytes in force; the e2e build hands its own ruleset in this way. */
  @Synchronized
  fun install(bytes: ByteArray) {
    if (bytes.isEmpty()) {
      file.delete()
      cached = null
      return
    }
    if (file.exists() && file.readBytes().contentEquals(bytes)) return
    try {
      val next = File(file.parentFile, "${file.name}.new")
      next.writeBytes(bytes)
      check(next.renameTo(file)) { "the ruleset could not be put in place" }
      cached = null
    } catch (failed: IOException) {
      Log.w(LOG_TAG, "the ruleset could not be kept", failed)
    }
  }
}
