package io.github.frozik.smartdialer.feature.call.infrastructure

import android.content.Context
import android.net.Uri
import android.os.UserManager
import android.provider.ContactsContract.PhoneLookup
import android.provider.Settings

/** The ringtone a caller's contact asks for: its own, none at all, or — no contact, no choice — the phone's. */
internal class ContactRingtones(private val context: Context) {
  sealed interface Ringtone {
    data class Sound(val uri: Uri) : Ringtone

    data object Silent : Ringtone
  }

  /**
   * Reads the contacts: call it off the main thread. A hidden number, no permission, or a phone not
   * unlocked since it started — contacts are closed then — rings the phone's ringtone.
   */
  fun of(number: String?): Ringtone {
    val phone = Ringtone.Sound(Settings.System.DEFAULT_RINGTONE_URI)
    if (number == null || !context.getSystemService(UserManager::class.java).isUserUnlocked) return phone
    val chosen =
      try {
        context.contentResolver.query(
          Uri.withAppendedPath(PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number)),
          arrayOf(PhoneLookup.CUSTOM_RINGTONE),
          null,
          null,
          null,
        )?.use { row ->
          if (row.moveToFirst() && !row.isNull(0)) row.getString(0) else null
        }
      } catch (refused: SecurityException) {
        null
      }
    return when {
      chosen == null -> phone
      chosen.isEmpty() -> Ringtone.Silent
      else -> Ringtone.Sound(Uri.parse(chosen))
    }
  }
}
