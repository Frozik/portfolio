package io.github.frozik.smartdialer.feature.contacts.infrastructure

import android.content.ContentResolver
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.database.ContentObserver
import android.database.Cursor
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.CallLog.Calls
import android.provider.ContactsContract
import android.provider.ContactsContract.CommonDataKinds.Email
import android.provider.ContactsContract.CommonDataKinds.Event
import android.provider.ContactsContract.CommonDataKinds.Nickname
import android.provider.ContactsContract.CommonDataKinds.Note
import android.provider.ContactsContract.CommonDataKinds.Organization
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.ContactsContract.CommonDataKinds.StructuredPostal
import android.provider.ContactsContract.CommonDataKinds.Website
import android.provider.ContactsContract.Contacts
import android.provider.ContactsContract.Data
import android.provider.ContactsContract.RawContacts
import android.telephony.PhoneNumberUtils
import android.telephony.TelephonyManager
import android.util.Log
import io.github.frozik.smartdialer.feature.contacts.application.ContactsSource
import io.github.frozik.smartdialer.feature.contacts.domain.AppAction
import io.github.frozik.smartdialer.feature.contacts.domain.ContactCard
import io.github.frozik.smartdialer.feature.contacts.domain.ContactEntry
import io.github.frozik.smartdialer.feature.contacts.domain.ContactNumber
import io.github.frozik.smartdialer.feature.contacts.domain.ContactValue
import io.github.frozik.smartdialer.feature.contacts.domain.LastCall
import io.github.frozik.smartdialer.feature.contacts.domain.LastCallKind
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.flow.conflate
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map
import java.util.Locale

/** The newest calls searched for a contact's last one: enough for anyone called this year. */
private const val CALLS_SEARCHED = 500

private const val LOG_TAG = "SmartDialerContacts"

/** The phone book's old kinds the SDK deprecates, though rows of them remain. */
private const val IM_KIND = "vnd.android.cursor.item/im"
private const val SIP_KIND = "vnd.android.cursor.item/sip_address"

/** The phone book's own kinds of data: never another app's action. */
private val OWN_KINDS =
  setOf(
    Phone.CONTENT_ITEM_TYPE, Email.CONTENT_ITEM_TYPE, StructuredPostal.CONTENT_ITEM_TYPE, Event.CONTENT_ITEM_TYPE, Website.CONTENT_ITEM_TYPE,
    Nickname.CONTENT_ITEM_TYPE, Organization.CONTENT_ITEM_TYPE, Note.CONTENT_ITEM_TYPE, ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE,
    ContactsContract.CommonDataKinds.Photo.CONTENT_ITEM_TYPE, ContactsContract.CommonDataKinds.GroupMembership.CONTENT_ITEM_TYPE,
    ContactsContract.CommonDataKinds.Identity.CONTENT_ITEM_TYPE, IM_KIND,
    ContactsContract.CommonDataKinds.Relation.CONTENT_ITEM_TYPE, SIP_KIND,
  )

private const val GOOGLE_ACCOUNT = "com.google"

/** The letter the phone book files a contact under in the phone's language: a provider column the SDK keeps hidden. */
private const val PHONEBOOK_LABEL = "phonebook_label"

private val LIST_COLUMNS =
  arrayOf(
    Contacts._ID,
    Contacts.LOOKUP_KEY,
    Contacts.DISPLAY_NAME_PRIMARY,
    Contacts.PHOTO_URI,
    Contacts.PHOTO_THUMBNAIL_URI,
    Contacts.STARRED,
    Contacts.PINNED,
    PHONEBOOK_LABEL,
  )

/** The phone book through `ContactsContract`, read on the I/O dispatcher and again after each change; null without access. */
class ContentContactBook(private val context: Context) : ContactsSource {
  private val resolver: ContentResolver get() = context.contentResolver

  override fun contacts(): Flow<List<ContactEntry>?> = changes(ContactsContract.AUTHORITY_URI).map { readList() }.flowOn(Dispatchers.IO)

  override fun card(lookupUri: String): Flow<ContactCard?> = changes(ContactsContract.AUTHORITY_URI).map { readCard(Uri.parse(lookupUri)) }.flowOn(Dispatchers.IO)

  override fun lastCall(numbers: List<String>): Flow<LastCall?> = changes(Calls.CONTENT_URI).map { readLastCall(numbers) }.flowOn(Dispatchers.IO)

  private fun changes(uri: Uri): Flow<Unit> = callbackFlow {
    val observer =
      object : ContentObserver(Handler(Looper.getMainLooper())) {
        override fun onChange(selfChange: Boolean) {
          trySend(Unit)
        }
      }
    val watching =
      try {
        resolver.registerContentObserver(uri, true, observer)
        true
      } catch (refused: SecurityException) {
        false
      }
    trySend(Unit)
    awaitClose { if (watching) resolver.unregisterContentObserver(observer) }
  }.conflate()

  private fun readList(): List<ContactEntry>? = try {
    resolver.query(Contacts.CONTENT_URI, LIST_COLUMNS, "${Contacts.HAS_PHONE_NUMBER} = 1", null, Contacts.SORT_KEY_PRIMARY)?.use { row ->
      generateSequence {
        if (!row.moveToNext()) return@generateSequence null
        val id = row.long(Contacts._ID)
        ContactEntry(
          id = id,
          lookupUri = Contacts.getLookupUri(id, row.text(Contacts.LOOKUP_KEY)).toString(),
          name = row.text(Contacts.DISPLAY_NAME_PRIMARY).orEmpty(),
          photo = row.text(Contacts.PHOTO_THUMBNAIL_URI) ?: row.text(Contacts.PHOTO_URI),
          starred = row.int(Contacts.STARRED) == 1,
          section = row.text(PHONEBOOK_LABEL) ?: "#",
          pinned = row.int(Contacts.PINNED),
        )
      }.filter { it.name.isNotBlank() }.toList()
    }.orEmpty()
  } catch (refused: SecurityException) {
    null
  }

  private fun readCard(lookupUri: Uri): ContactCard? = try {
    val contactUri = Contacts.lookupContact(resolver, lookupUri) ?: return null
    val columns =
      arrayOf(Contacts._ID, Contacts.LOOKUP_KEY, Contacts.DISPLAY_NAME_PRIMARY, Contacts.PHOTO_URI, Contacts.STARRED, Contacts.CUSTOM_RINGTONE, Contacts.SEND_TO_VOICEMAIL)
    resolver.query(contactUri, columns, null, null, null)?.use { row ->
      if (!row.moveToFirst()) return@use null
      val id = row.long(Contacts._ID)
      val data = readData(id)
      ContactCard(
        id = id,
        lookupUri = Contacts.getLookupUri(id, row.text(Contacts.LOOKUP_KEY)).toString(),
        name = row.text(Contacts.DISPLAY_NAME_PRIMARY).orEmpty(),
        nickname = data.nickname,
        organization = data.organization,
        photo = row.text(Contacts.PHOTO_URI),
        starred = row.int(Contacts.STARRED) == 1,
        numbers = data.numbers.distinctBy { PhoneNumberUtils.normalizeNumber(it.number) },
        emails = data.emails,
        addresses = data.addresses,
        events = data.events,
        websites = data.websites,
        note = data.note,
        accounts = readAccounts(id),
        appActions = data.appActions,
        ringtone = row.text(Contacts.CUSTOM_RINGTONE),
        toVoicemail = row.int(Contacts.SEND_TO_VOICEMAIL) == 1,
      )
    }
  } catch (refused: SecurityException) {
    null
  } catch (stale: IllegalArgumentException) {
    Log.w(LOG_TAG, "the contact's key leads nowhere", stale)
    null
  }

  private class DataRows {
    val numbers = mutableListOf<ContactNumber>()
    val emails = mutableListOf<ContactValue>()
    val addresses = mutableListOf<ContactValue>()
    val events = mutableListOf<ContactValue>()
    val websites = mutableListOf<ContactValue>()
    var nickname: String? = null
    var organization: String? = null
    var note: String? = null
    val appActions = mutableListOf<AppAction>()
  }

  private fun readData(contactId: Long): DataRows {
    val rows = DataRows()
    val columns = arrayOf(Data._ID, Data.MIMETYPE, Data.DATA1, Data.DATA2, Data.DATA3, Data.DATA4, Data.IS_SUPER_PRIMARY)
    resolver.query(Data.CONTENT_URI, columns, "${Data.CONTACT_ID} = ?", arrayOf(contactId.toString()), "${Data.IS_SUPER_PRIMARY} DESC, ${Data._ID}")?.use { row ->
      while (row.moveToNext()) {
        val mimeType = row.text(Data.MIMETYPE)
        if (mimeType in OWN_KINDS) ownRow(row, mimeType, rows) else appActionOf(row)?.let(rows.appActions::add)
      }
    }
    return rows
  }

  /** A row of the phone book's own kinds into the card's data; one without a value is nothing to show. */
  private fun ownRow(row: Cursor, mimeType: String?, rows: DataRows) {
    val res = context.resources
    val value = row.text(Data.DATA1) ?: return
    val type = row.int(Data.DATA2)
    val custom = row.text(Data.DATA3)
    when (mimeType) {
      Phone.CONTENT_ITEM_TYPE ->
        rows.numbers += ContactNumber(row.long(Data._ID), value, typeLabel(type, custom) { Phone.getTypeLabel(res, type, custom) }, row.int(Data.IS_SUPER_PRIMARY) == 1)

      Email.CONTENT_ITEM_TYPE -> rows.emails += ContactValue(value, typeLabel(type, custom) { Email.getTypeLabel(res, type, custom) })

      StructuredPostal.CONTENT_ITEM_TYPE -> rows.addresses += ContactValue(value, typeLabel(type, custom) { StructuredPostal.getTypeLabel(res, type, custom) })

      Event.CONTENT_ITEM_TYPE -> rows.events += ContactValue(value, typeLabel(type, custom) { res.getString(Event.getTypeResource(type)) })

      Website.CONTENT_ITEM_TYPE -> rows.websites += ContactValue(value, null)

      Nickname.CONTENT_ITEM_TYPE -> rows.nickname = value

      Organization.CONTENT_ITEM_TYPE -> rows.organization = listOfNotNull(value, row.text(Data.DATA4)).joinToString(" · ")

      Note.CONTENT_ITEM_TYPE -> rows.note = value
    }
  }

  /**
   * A row another app — a messenger — put on the contact, as Google Contacts lists it under
   * «Connected apps»: its words from the row, the app that opens its type. Rows of the phone book's
   * own kinds are not apps' actions.
   */
  private fun appActionOf(row: Cursor): AppAction? {
    val mimeType = row.text(Data.MIMETYPE)?.takeIf { it !in OWN_KINDS } ?: return null
    val label = row.text(Data.DATA3) ?: row.text(Data.DATA2) ?: return null
    val dataId = row.long(Data._ID)
    val handler =
      context.packageManager.queryIntentActivities(Intent(Intent.ACTION_VIEW).setDataAndType(ContentUris.withAppendedId(Data.CONTENT_URI, dataId), mimeType), 0).firstOrNull()
        ?: return null
    return AppAction(dataId, mimeType, label, handler.loadLabel(context.packageManager).toString())
  }

  /** «Mobile», «Work» or the user's own word; none for a custom kind left unnamed. */
  private fun typeLabel(type: Int, custom: String?, label: () -> CharSequence): String? =
    if (type == ContactsContract.CommonDataKinds.BaseTypes.TYPE_CUSTOM && custom.isNullOrBlank()) null else label().toString()

  private fun readAccounts(contactId: Long): List<String> = resolver.query(
    RawContacts.CONTENT_URI,
    arrayOf(RawContacts.ACCOUNT_TYPE, RawContacts.ACCOUNT_NAME),
    "${RawContacts.CONTACT_ID} = ? AND ${RawContacts.DELETED} = 0",
    arrayOf(contactId.toString()),
    null,
  )?.use { row ->
    generateSequence {
      if (!row.moveToNext()) return@generateSequence null
      val type = row.text(RawContacts.ACCOUNT_TYPE)
      val name = row.text(RawContacts.ACCOUNT_NAME)
      if (type == GOOGLE_ACCOUNT && name != null) "Google · $name" else name ?: ""
    }.toList()
  }.orEmpty().distinct()

  private fun readLastCall(numbers: List<String>): LastCall? {
    if (numbers.isEmpty()) return null
    val country = context.getSystemService(TelephonyManager::class.java)?.networkCountryIso?.uppercase(Locale.ROOT).orEmpty()
    val uri = Calls.CONTENT_URI.buildUpon().appendQueryParameter(Calls.LIMIT_PARAM_KEY, CALLS_SEARCHED.toString()).build()
    return try {
      resolver.query(
        uri,
        arrayOf(Calls.NUMBER, Calls.TYPE, Calls.DURATION, Calls.DATE, Calls.CACHED_NUMBER_TYPE, Calls.CACHED_NUMBER_LABEL),
        null,
        null,
        "${Calls.DATE} DESC",
      )?.use { row ->
        val same = { number: String? -> number != null && numbers.any { PhoneNumberUtils.areSamePhoneNumber(it, number, country) } }
        generateSequence { row.takeIf { it.moveToNext() } }.firstOrNull { same(it.text(Calls.NUMBER)) }?.let(::lastCallOf)
      }
    } catch (refused: SecurityException) {
      null
    }
  }

  private fun lastCallOf(row: Cursor): LastCall {
    val type = row.int(Calls.TYPE)
    val duration = row.long(Calls.DURATION)
    val kind =
      when (type) {
        Calls.MISSED_TYPE -> LastCallKind.MISSED
        Calls.REJECTED_TYPE -> LastCallKind.REJECTED
        Calls.BLOCKED_TYPE -> LastCallKind.BLOCKED
        Calls.OUTGOING_TYPE -> if (duration > 0) LastCallKind.TALKED else LastCallKind.OUTGOING
        else -> if (duration > 0) LastCallKind.TALKED else LastCallKind.MISSED
      }
    val numberType = row.int(Calls.CACHED_NUMBER_TYPE)
    val custom = row.text(Calls.CACHED_NUMBER_LABEL)
    return LastCall(
      kind = kind,
      incoming = type != Calls.OUTGOING_TYPE,
      durationSeconds = duration,
      atMs = row.long(Calls.DATE),
      label = if (numberType == 0 && custom.isNullOrBlank()) null else Phone.getTypeLabel(context.resources, numberType, custom).toString(),
    )
  }
}

private fun Cursor.text(column: String): String? = getString(getColumnIndexOrThrow(column))?.takeIf { it.isNotBlank() }

private fun Cursor.int(column: String): Int = getInt(getColumnIndexOrThrow(column))

private fun Cursor.long(column: String): Long = getLong(getColumnIndexOrThrow(column))
