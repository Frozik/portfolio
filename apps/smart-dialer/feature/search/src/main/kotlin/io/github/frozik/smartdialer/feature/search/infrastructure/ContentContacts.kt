package io.github.frozik.smartdialer.feature.search.infrastructure

import android.content.Context
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.ContactsContract
import android.provider.ContactsContract.CommonDataKinds.Phone
import io.github.frozik.smartdialer.feature.search.application.ContactsSource
import io.github.frozik.smartdialer.feature.search.domain.ContactPhone
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.flow.conflate
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map

private val COLUMNS =
  arrayOf(Phone.CONTACT_ID, Phone.LOOKUP_KEY, Phone.DISPLAY_NAME_PRIMARY, Phone.NUMBER, Phone.TYPE, Phone.LABEL, Phone.STARRED, Phone.PHOTO_URI, Phone.PHOTO_THUMBNAIL_URI)

/** The contacts' phone numbers, kept whole in memory (a phone book of thousands is a few hundred kilobytes); none without the permission. */
class ContentContacts(private val context: Context) : ContactsSource {
  override fun phones(): Flow<List<ContactPhone>> = changes().map { read() }.flowOn(Dispatchers.IO)

  private fun changes(): Flow<Unit> = callbackFlow {
    val observer =
      object : ContentObserver(Handler(Looper.getMainLooper())) {
        override fun onChange(selfChange: Boolean) {
          trySend(Unit)
        }
      }
    val watching =
      try {
        context.contentResolver.registerContentObserver(ContactsContract.Contacts.CONTENT_URI, true, observer)
        true
      } catch (refused: SecurityException) {
        false
      }
    trySend(Unit)
    awaitClose { if (watching) context.contentResolver.unregisterContentObserver(observer) }
  }.conflate()

  private fun read(): List<ContactPhone> = try {
    context.contentResolver.query(Phone.CONTENT_URI, COLUMNS, null, null, null)?.use { row ->
      generateSequence {
        if (!row.moveToNext()) return@generateSequence null
        val type = row.getInt(row.getColumnIndexOrThrow(Phone.TYPE))
        val label = row.getString(row.getColumnIndexOrThrow(Phone.LABEL))
        val contactId = row.getLong(row.getColumnIndexOrThrow(Phone.CONTACT_ID))
        val text = { column: String -> row.getString(row.getColumnIndexOrThrow(column))?.takeIf { it.isNotBlank() } }
        ContactPhone(
          contactId = contactId,
          name = row.getString(row.getColumnIndexOrThrow(Phone.DISPLAY_NAME_PRIMARY)).orEmpty(),
          number = row.getString(row.getColumnIndexOrThrow(Phone.NUMBER)).orEmpty(),
          label = Phone.getTypeLabel(context.resources, type, label).toString(),
          starred = row.getInt(row.getColumnIndexOrThrow(Phone.STARRED)) == 1,
          photo = text(Phone.PHOTO_URI) ?: text(Phone.PHOTO_THUMBNAIL_URI),
          contactUri = ContactsContract.Contacts.getLookupUri(contactId, text(Phone.LOOKUP_KEY)).toString(),
        )
      }.filter { it.number.isNotBlank() }.toList()
    }.orEmpty()
  } catch (refused: SecurityException) {
    emptyList()
  }
}
