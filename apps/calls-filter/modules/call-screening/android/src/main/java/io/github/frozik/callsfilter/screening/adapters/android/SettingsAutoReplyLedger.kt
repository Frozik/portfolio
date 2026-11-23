package io.github.frozik.callsfilter.screening.adapters.android

import io.github.frozik.callsfilter.screening.application.AutoReplyLedger

/** When each number last got an auto-reply; a fact of this phone only. */
class SettingsAutoReplyLedger(private val settings: SettingsTable) : AutoReplyLedger {
  override fun lastSentAt(number: String): Long? = settings.long(AUTO_REPLY_PREFIX + number)?.takeIf { it > 0L }

  override fun markSent(number: String, epochMs: Long) {
    settings.putLong(AUTO_REPLY_PREFIX + number, epochMs)
  }
}
