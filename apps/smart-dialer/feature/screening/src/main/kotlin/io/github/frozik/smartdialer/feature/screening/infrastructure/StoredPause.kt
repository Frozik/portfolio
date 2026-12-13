package io.github.frozik.smartdialer.feature.screening.infrastructure

import android.content.Context
import io.github.frozik.smartdialer.feature.screening.application.FilterPause

private const val UNTIL = "until.ms"

/** The pause in device-protected preferences: a call before the first unlock knows of it too. */
class StoredPause(context: Context) : FilterPause {
  private val prefs = context.applicationContext.createDeviceProtectedStorageContext().getSharedPreferences("filter_pause", Context.MODE_PRIVATE)

  override fun untilMs(): Long? = prefs.getLong(UNTIL, 0).takeIf { it > System.currentTimeMillis() }

  override fun pauseUntil(ms: Long) {
    prefs.edit().putLong(UNTIL, ms).apply()
  }

  override fun resume() {
    prefs.edit().remove(UNTIL).apply()
  }
}
