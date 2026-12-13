package io.github.frozik.smartdialer.skins.pixel

import android.content.Context
import android.telephony.PhoneNumberUtils
import android.telephony.TelephonyManager
import java.util.Locale

/**
 * The country numbers are grouped for: the network's, else the SIM's, else the phone's language's.
 * The language alone misleads — Russian on a phone in the Netherlands would group Dutch numbers the
 * Russian way.
 */
internal object PhoneCountry {
  @Volatile
  var iso: String = Locale.getDefault().country
    private set

  fun learn(context: Context) {
    val telephony = context.getSystemService(TelephonyManager::class.java)
    iso = listOfNotNull(telephony?.networkCountryIso, telephony?.simCountryIso).firstOrNull { it.isNotBlank() }?.uppercase(Locale.ROOT) ?: Locale.getDefault().country
  }
}

/** The number grouped as the phone's country writes it; an international one keeps its own country's grouping. */
internal fun formatted(number: String): String = PhoneNumberUtils.formatNumber(number, PhoneCountry.iso) ?: number
