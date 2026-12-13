package io.github.frozik.smartdialer.feature.contacts.infrastructure

import android.content.ContentValues
import android.content.Context
import android.provider.ContactsContract
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.ContactsContract.Contacts
import android.provider.ContactsContract.Data
import android.util.Log
import io.github.frozik.smartdialer.feature.contacts.application.ContactWriter
import io.github.frozik.smartdialer.feature.contacts.domain.ContactEntry
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val LOG_TAG = "SmartDialerContacts"

/** The star, the favourites' order and the default number, written to the phone book itself so every app sees them. */
class ContentContactWriter(private val context: Context) : ContactWriter {
  private val resolver get() = context.contentResolver

  override suspend fun setStarred(contactId: Long, starred: Boolean, favourites: List<ContactEntry>): Boolean = withContext(Dispatchers.IO) {
    try {
      if (starred) {
        favourites.filter { it.id != contactId }.forEachIndexed { index, favourite -> ContactsContract.PinnedPositions.pin(resolver, favourite.id, index + 1) }
        ContactsContract.PinnedPositions.pin(resolver, contactId, favourites.count { it.id != contactId } + 1)
      }
      resolver.update(Contacts.CONTENT_URI, ContentValues().apply { put(Contacts.STARRED, if (starred) 1 else 0) }, "${Contacts._ID} = ?", arrayOf(contactId.toString())) > 0
    } catch (refused: SecurityException) {
      Log.w(LOG_TAG, "the phone book refused the star", refused)
      false
    }
  }

  override suspend fun setDefaultNumber(dataId: Long) = withContext(Dispatchers.IO) {
    write {
      resolver.update(
        Data.CONTENT_URI,
        ContentValues().apply {
          put(Data.IS_PRIMARY, 1)
          put(Data.IS_SUPER_PRIMARY, 1)
        },
        "${Data._ID} = ?",
        arrayOf(dataId.toString()),
      )
    }
  }

  override suspend fun clearDefaultNumber(contactId: Long) = withContext(Dispatchers.IO) {
    write {
      resolver.update(
        Data.CONTENT_URI,
        ContentValues().apply {
          put(Data.IS_PRIMARY, 0)
          put(Data.IS_SUPER_PRIMARY, 0)
        },
        "${Data.CONTACT_ID} = ? AND ${Data.MIMETYPE} = ?",
        arrayOf(contactId.toString(), Phone.CONTENT_ITEM_TYPE),
      )
    }
  }

  override suspend fun contactIdOf(pickedUri: String): Long? = withContext(Dispatchers.IO) {
    try {
      Contacts.lookupContact(resolver, android.net.Uri.parse(pickedUri))?.let { android.content.ContentUris.parseId(it) }
    } catch (refused: SecurityException) {
      Log.w(LOG_TAG, "the picked contact is out of reach", refused)
      null
    }
  }

  private fun write(change: () -> Unit) {
    try {
      change()
    } catch (refused: SecurityException) {
      Log.w(LOG_TAG, "the phone book refused the change", refused)
    }
  }
}
