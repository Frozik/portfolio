package io.github.frozik.smartdialer.feature.screening.infrastructure

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.telephony.SmsManager
import android.telephony.TelephonyManager
import android.util.Log
import io.github.frozik.smartdialer.feature.screening.application.AutoReplyLedger
import io.github.frozik.smartdialer.feature.screening.application.Roaming
import io.github.frozik.smartdialer.feature.screening.application.SmsSender

private const val LOG_TAG = "SmartDialerScreening"

/** SMS through the phone's default SIM, once the user allowed the dialer to send them. */
class AndroidSmsSender(private val context: Context) : SmsSender {
  override fun canSend(): Boolean = context.checkSelfPermission(Manifest.permission.SEND_SMS) == PackageManager.PERMISSION_GRANTED

  override fun send(rawNumber: String, text: String) {
    try {
      val sms = context.getSystemService(SmsManager::class.java) ?: return
      sms.sendMultipartTextMessage(rawNumber, null, sms.divideMessage(text), null, null)
    } catch (refused: SecurityException) {
      Log.w(LOG_TAG, "the SMS could not be sent", refused)
    } catch (rejected: IllegalArgumentException) {
      Log.w(LOG_TAG, "the SMS could not be sent", rejected)
    }
  }
}

/** When each number was last answered, in device-protected preferences: a rejection before the first unlock may answer too. */
class StoredAutoReplies(context: Context) : AutoReplyLedger {
  private val prefs = context.applicationContext.createDeviceProtectedStorageContext().getSharedPreferences("auto_replies", Context.MODE_PRIVATE)

  override fun lastSentAt(number: String): Long? = prefs.getLong(number, 0).takeIf { it > 0 }

  override fun markSent(number: String, atMs: Long) {
    prefs.edit().putLong(number, atMs).apply()
  }

  /** How many numbers were ever answered: what the test build reports. */
  fun answered(): Int = prefs.all.size
}

class TelephonyRoaming(private val context: Context) : Roaming {
  override fun isRoaming(): Boolean = context.getSystemService(TelephonyManager::class.java)?.isNetworkRoaming == true
}
