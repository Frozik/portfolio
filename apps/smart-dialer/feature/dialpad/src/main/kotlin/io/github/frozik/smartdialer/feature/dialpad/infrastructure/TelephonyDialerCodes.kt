package io.github.frozik.smartdialer.feature.dialpad.infrastructure

import android.content.Context
import android.telephony.TelephonyManager
import android.util.Log
import io.github.frozik.smartdialer.feature.dialpad.application.DialerCodes

private const val LOG_TAG = "SmartDialerDialpad"

/** The phone's codes through Telephony: the default dialer may send secret codes; the IMEI it reads only where the phone allows it. */
class TelephonyDialerCodes(private val context: Context) : DialerCodes {
  private val telephony get() = context.getSystemService(TelephonyManager::class.java)

  override fun secret(code: String) {
    try {
      telephony?.sendDialerSpecialCode(code)
    } catch (refused: SecurityException) {
      Log.w(LOG_TAG, "the phone took no secret code from the dialer", refused)
    }
  }

  override fun deviceIds(): List<String> {
    val phone = telephony ?: return emptyList()
    return try {
      (0 until phone.activeModemCount).mapNotNull { slot -> phone.getImei(slot) }
    } catch (refused: SecurityException) {
      Log.w(LOG_TAG, "the phone keeps its IMEI from the dialer", refused)
      emptyList()
    }
  }
}
