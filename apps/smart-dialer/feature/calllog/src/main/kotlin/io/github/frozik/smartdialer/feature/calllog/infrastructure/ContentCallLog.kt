package io.github.frozik.smartdialer.feature.calllog.infrastructure

import android.content.Context
import android.database.ContentObserver
import android.database.Cursor
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.BlockedNumberContract
import android.provider.BlockedNumberContract.BlockedNumbers
import android.provider.CallLog.Calls
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.ContactsContract.Contacts
import android.provider.ContactsContract.PhoneLookup
import android.telecom.TelecomManager
import android.util.Log
import io.github.frozik.smartdialer.feature.calllog.application.CallLogSource
import io.github.frozik.smartdialer.feature.calllog.domain.CallKind
import io.github.frozik.smartdialer.feature.calllog.domain.CallLogEntry
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.flow.conflate
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map
import java.time.Instant

/** The newest this many calls: Google's dialer shows no more either, and a long log costs only scrolling. */
private const val LOG_LIMIT = 500

private const val LOG_TAG = "SmartDialerCallLog"

private val COLUMNS =
  arrayOf(
    Calls._ID, Calls.NUMBER, Calls.CACHED_NAME, Calls.TYPE, Calls.DATE, Calls.DURATION, Calls.NUMBER_PRESENTATION, Calls.CACHED_NUMBER_TYPE, Calls.CACHED_NUMBER_LABEL,
    Calls.GEOCODED_LOCATION, Calls.PHONE_ACCOUNT_COMPONENT_NAME, Calls.PHONE_ACCOUNT_ID,
  )

private val LOOKUP_COLUMNS =
  arrayOf(PhoneLookup.CONTACT_ID, PhoneLookup.LOOKUP_KEY, PhoneLookup.DISPLAY_NAME, PhoneLookup.TYPE, PhoneLookup.LABEL, PhoneLookup.PHOTO_URI, PhoneLookup.PHOTO_THUMBNAIL_URI)

/** The contact a logged number belongs to now: the log's cached name and kind go stale, and the photo is never in it. */
private data class NumberOwner(val name: String?, val label: String?, val uri: String, val photo: String?)

/**
 * `CallLog.Calls` read on the I/O dispatcher, again after each change of the log or of the contacts.
 * Without the permission — the user kept the phone's dialer — the log is empty and nothing is watched.
 */
class ContentCallLog(private val context: Context) : CallLogSource {
  override fun entries(): Flow<List<CallLogEntry>> = changes().map { read() }.flowOn(Dispatchers.IO)

  private fun changes(): Flow<Unit> = callbackFlow {
    val observer =
      object : ContentObserver(Handler(Looper.getMainLooper())) {
        override fun onChange(selfChange: Boolean) {
          trySend(Unit)
        }
      }
    val watched = listOf(Calls.CONTENT_URI, Contacts.CONTENT_URI, BlockedNumbers.CONTENT_URI).filter { uri ->
      try {
        context.contentResolver.registerContentObserver(uri, true, observer)
        true
      } catch (refused: SecurityException) {
        false
      }
    }
    trySend(Unit)
    awaitClose { if (watched.isNotEmpty()) context.contentResolver.unregisterContentObserver(observer) }
  }.conflate()

  private fun read(): List<CallLogEntry> = readWhere(null, null)

  /** The newest rows that match [selection]; none without the permission. */
  internal fun readWhere(selection: String?, args: Array<String>?): List<CallLogEntry> = try {
    val uri = Calls.CONTENT_URI.buildUpon().appendQueryParameter(Calls.LIMIT_PARAM_KEY, LOG_LIMIT.toString()).build()
    val known = Known(simNames())
    context.contentResolver.query(uri, COLUMNS, selection, args, "${Calls.DATE} DESC")?.use { cursor ->
      generateSequence { if (cursor.moveToNext()) entryOf(cursor, known) else null }.toList()
    }.orEmpty()
  } catch (refused: SecurityException) {
    emptyList()
  }

  /** What one reading of the log learns once per number: whose it is, whether it is blocked. */
  private class Known(val sims: Map<String, String>) {
    val owners = mutableMapOf<String, NumberOwner?>()
    val blocked = mutableMapOf<String, Boolean>()
  }

  private fun entryOf(row: Cursor, known: Known): CallLogEntry {
    val owners = known.owners
    val shown = row.getInt(row.getColumnIndexOrThrow(Calls.NUMBER_PRESENTATION)) == Calls.PRESENTATION_ALLOWED
    val number = row.getString(row.getColumnIndexOrThrow(Calls.NUMBER))?.takeIf { shown && it.isNotBlank() }
    val owner = number?.let { owners.getOrPut(it) { ownerOf(it) } }
    val cachedLabel = labelOf(row.getInt(row.getColumnIndexOrThrow(Calls.CACHED_NUMBER_TYPE)), row.getString(row.getColumnIndexOrThrow(Calls.CACHED_NUMBER_LABEL)))
    return CallLogEntry(
      id = row.getLong(row.getColumnIndexOrThrow(Calls._ID)),
      number = number,
      name = owner?.name ?: row.getString(row.getColumnIndexOrThrow(Calls.CACHED_NAME))?.takeIf { it.isNotBlank() },
      kind = kindOf(row.getInt(row.getColumnIndexOrThrow(Calls.TYPE))),
      at = Instant.ofEpochMilli(row.getLong(row.getColumnIndexOrThrow(Calls.DATE))),
      durationSeconds = row.getLong(row.getColumnIndexOrThrow(Calls.DURATION)),
      place = owner?.label ?: cachedLabel ?: row.getString(row.getColumnIndexOrThrow(Calls.GEOCODED_LOCATION))?.takeIf { it.isNotBlank() },
      contactUri = owner?.uri,
      photo = owner?.photo,
      blocked = number != null && known.blocked.getOrPut(number) { isBlocked(number) },
      sim = known.sims["${row.getString(row.getColumnIndexOrThrow(Calls.PHONE_ACCOUNT_COMPONENT_NAME))}/${row.getString(row.getColumnIndexOrThrow(Calls.PHONE_ACCOUNT_ID))}"],
    )
  }

  private fun ownerOf(number: String): NumberOwner? = try {
    context.contentResolver.query(Uri.withAppendedPath(PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number)), LOOKUP_COLUMNS, null, null, null)?.use { row ->
      if (!row.moveToFirst()) return@use null
      val text = { column: String -> row.getString(row.getColumnIndexOrThrow(column))?.takeIf { it.isNotBlank() } }
      NumberOwner(
        name = text(PhoneLookup.DISPLAY_NAME),
        label = labelOf(row.getInt(row.getColumnIndexOrThrow(PhoneLookup.TYPE)), text(PhoneLookup.LABEL)),
        uri = Contacts.getLookupUri(row.getLong(row.getColumnIndexOrThrow(PhoneLookup.CONTACT_ID)), text(PhoneLookup.LOOKUP_KEY)).toString(),
        photo = text(PhoneLookup.PHOTO_URI) ?: text(PhoneLookup.PHOTO_THUMBNAIL_URI),
      )
    }
  } catch (refused: SecurityException) {
    null
  }

  /** Whether the number is in the phone's block list; the list is the default dialer's to read. */
  private fun isBlocked(number: String): Boolean = try {
    BlockedNumberContract.isBlocked(context, number)
  } catch (refused: SecurityException) {
    Log.w(LOG_TAG, "the block list is closed to the dialer", refused)
    false
  } catch (locked: IllegalArgumentException) {
    Log.w(LOG_TAG, "the block list refused the number", locked)
    false
  }

  /** The SIMs' names by account, only when the phone has more than one to tell apart. */
  private fun simNames(): Map<String, String> = try {
    val telecom = context.getSystemService(TelecomManager::class.java)
    val accounts = telecom?.callCapablePhoneAccounts.orEmpty()
    if (accounts.size < 2) {
      emptyMap()
    } else {
      accounts.associate { "${it.componentName.flattenToString()}/${it.id}" to telecom?.getPhoneAccount(it)?.label?.toString().orEmpty() }
    }
  } catch (refused: SecurityException) {
    Log.w(LOG_TAG, "the SIMs are closed to the dialer", refused)
    emptyMap()
  }

  /** «Mobile», «Work» or the user's own word; none for a custom kind left unnamed. */
  private fun labelOf(type: Int, label: String?): String? =
    if (type == Phone.TYPE_CUSTOM && label.isNullOrBlank()) null else Phone.getTypeLabel(context.resources, type, label).toString()

  private fun kindOf(type: Int): CallKind = when (type) {
    Calls.OUTGOING_TYPE -> CallKind.OUTGOING
    Calls.MISSED_TYPE -> CallKind.MISSED
    Calls.REJECTED_TYPE -> CallKind.REJECTED
    Calls.BLOCKED_TYPE -> CallKind.BLOCKED
    Calls.VOICEMAIL_TYPE -> CallKind.VOICEMAIL
    else -> CallKind.INCOMING
  }
}
