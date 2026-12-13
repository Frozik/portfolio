package io.github.frozik.smartdialer.feature.calllog.infrastructure

import android.content.ContentValues
import android.content.Context
import android.provider.BlockedNumberContract.BlockedNumbers
import android.provider.CallLog.Calls
import android.util.Log
import io.github.frozik.smartdialer.feature.calllog.application.CallLogEditor
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val LOG_TAG = "SmartDialerCallLog"

/** Deletes rows of the phone's log, and blocks or unblocks numbers in the phone's own block list, which only the default dialer may write. */
class ContentCallLogEditor(private val context: Context) : CallLogEditor {
  private val resolver get() = context.contentResolver

  override suspend fun delete(ids: List<Long>) = withContext(Dispatchers.IO) {
    refusedIsLogged { resolver.delete(Calls.CONTENT_URI, "${Calls._ID} IN (${ids.joinToString(",")})", null) }
  }

  override suspend fun clear() = withContext(Dispatchers.IO) {
    refusedIsLogged { resolver.delete(Calls.CONTENT_URI, null, null) }
  }

  override suspend fun block(number: String) = withContext(Dispatchers.IO) {
    refusedIsLogged { resolver.insert(BlockedNumbers.CONTENT_URI, ContentValues().apply { put(BlockedNumbers.COLUMN_ORIGINAL_NUMBER, number) }) }
  }

  override suspend fun unblock(number: String) = withContext(Dispatchers.IO) {
    refusedIsLogged {
      val ids =
        resolver.query(BlockedNumbers.CONTENT_URI, arrayOf(BlockedNumbers.COLUMN_ID, BlockedNumbers.COLUMN_ORIGINAL_NUMBER), null, null, null)?.use { row ->
          generateSequence { row.takeIf { it.moveToNext() } }
            .filter { android.telephony.PhoneNumberUtils.areSamePhoneNumber(it.getString(1), number, countryOf(context)) }
            .map { it.getLong(0) }
            .toList()
        }.orEmpty()
      ids.forEach { resolver.delete(BlockedNumbers.CONTENT_URI, "${BlockedNumbers.COLUMN_ID} = ?", arrayOf(it.toString())) }
    }
  }

  private fun refusedIsLogged(change: () -> Unit) {
    try {
      change()
    } catch (refused: SecurityException) {
      Log.w(LOG_TAG, "the change was refused", refused)
    }
  }
}

/** The country the phone's network is in, for comparing numbers written with and without its code. */
internal fun countryOf(context: Context): String =
  context.getSystemService(android.telephony.TelephonyManager::class.java)?.networkCountryIso?.uppercase(java.util.Locale.ROOT).orEmpty()
