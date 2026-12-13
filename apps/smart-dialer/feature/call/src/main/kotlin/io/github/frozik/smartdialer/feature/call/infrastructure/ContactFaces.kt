package io.github.frozik.smartdialer.feature.call.infrastructure

import android.content.Context
import android.net.Uri
import android.os.UserManager
import android.provider.ContactsContract.PhoneLookup
import io.github.frozik.smartdialer.feature.call.application.CallerFaces
import java.io.IOException

/** The photo of the contact with this number: the large one when the contact has it, else the thumbnail. None before the first unlock, when contacts are closed. */
class ContactFaces(private val context: Context) : CallerFaces {
  override suspend fun faceOf(number: String): ByteArray? {
    if (!context.getSystemService(UserManager::class.java).isUserUnlocked) return null
    val lookup = Uri.withAppendedPath(PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number))
    val photo =
      try {
        context.contentResolver.query(lookup, arrayOf(PhoneLookup.PHOTO_URI, PhoneLookup.PHOTO_THUMBNAIL_URI), null, null, null)?.use { row ->
          if (row.moveToFirst()) row.getString(0) ?: row.getString(1) else null
        }
      } catch (refused: SecurityException) {
        null
      } ?: return null
    return try {
      context.contentResolver.openInputStream(Uri.parse(photo))?.use { it.readBytes() }
    } catch (missing: IOException) {
      null
    }
  }
}
