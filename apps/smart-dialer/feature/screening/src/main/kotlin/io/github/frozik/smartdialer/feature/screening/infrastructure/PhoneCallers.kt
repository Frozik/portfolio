package io.github.frozik.smartdialer.feature.screening.infrastructure

import android.content.Context
import android.net.Uri
import android.os.UserManager
import android.provider.ContactsContract.PhoneLookup
import com.google.i18n.phonenumbers.NumberParseException
import com.google.i18n.phonenumbers.PhoneNumberUtil
import com.google.i18n.phonenumbers.PhoneNumberUtil.PhoneNumberType
import io.github.frozik.callfilter.domain.Caller
import io.github.frozik.callfilter.domain.CallerContact
import io.github.frozik.callfilter.domain.NumberType
import io.github.frozik.smartdialer.feature.screening.application.CallerSource

private val NON_DIGITS = Regex("\\D")

/**
 * The caller as Calls Filter reads it: the number through the numbering plan as dialled from home,
 * and the address book's entry — none before the first unlock, when contacts are closed.
 */
class PhoneCallers(private val context: Context) : CallerSource {
  private val util = PhoneNumberUtil.getInstance()

  override fun callerOf(rawNumber: String?, homeCountry: String): Caller {
    val raw = rawNumber?.takeIf { it.any(Char::isDigit) } ?: return Caller(null, null, null, null)
    val parsed =
      try {
        util.parse(raw, homeCountry)
      } catch (unparsable: NumberParseException) {
        null
      }
    val digits = parsed?.let { util.format(it, PhoneNumberUtil.PhoneNumberFormat.E164).removePrefix("+") } ?: raw.replace(NON_DIGITS, "")
    return Caller(
      number = digits,
      country = parsed?.let(util::getRegionCodeForNumber)?.takeIf { it != "ZZ" },
      type = parsed?.let { typeOf(util.getNumberType(it)) },
      contact = contactOf(raw),
    )
  }

  private fun typeOf(type: PhoneNumberType): NumberType = when (type) {
    PhoneNumberType.MOBILE -> NumberType.MOBILE
    PhoneNumberType.FIXED_LINE, PhoneNumberType.FIXED_LINE_OR_MOBILE -> NumberType.FIXED_LINE
    PhoneNumberType.PREMIUM_RATE -> NumberType.PREMIUM_RATE
    PhoneNumberType.SHARED_COST -> NumberType.SHARED_COST
    PhoneNumberType.VOIP -> NumberType.VOIP
    PhoneNumberType.TOLL_FREE -> NumberType.TOLL_FREE
    else -> NumberType.OTHER
  }

  private fun contactOf(raw: String): CallerContact? {
    if (context.getSystemService(UserManager::class.java)?.isUserUnlocked != true) return null
    return try {
      context.contentResolver.query(
        Uri.withAppendedPath(PhoneLookup.CONTENT_FILTER_URI, Uri.encode(raw)),
        arrayOf(PhoneLookup.CONTACT_ID, PhoneLookup.DISPLAY_NAME),
        null,
        null,
        null,
      )
        ?.use { row -> if (row.moveToFirst()) CallerContact(row.getString(0).orEmpty(), row.getString(1).orEmpty()) else null }
    } catch (refused: SecurityException) {
      null
    }
  }
}
