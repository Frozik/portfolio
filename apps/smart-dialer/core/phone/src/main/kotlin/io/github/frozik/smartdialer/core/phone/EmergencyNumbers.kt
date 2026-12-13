package io.github.frozik.smartdialer.core.phone

import android.content.Context
import android.telephony.TelephonyManager

/** Whether a number reaches emergency services, by the SIM's and the country's lists. */
fun interface EmergencyNumbers {
  fun isEmergency(number: String): Boolean
}

/**
 * Telephony's lists. It throws while it is not up yet and on a phone that cannot call: the number
 * is then taken for an ordinary one, which only means it is dialled the ordinary way.
 */
class TelephonyEmergencyNumbers(private val context: Context) : EmergencyNumbers {
  override fun isEmergency(number: String): Boolean = number.isNotBlank() &&
    try {
      context.getSystemService(TelephonyManager::class.java)?.isEmergencyNumber(number) == true
    } catch (_: IllegalStateException) {
      false
    } catch (_: UnsupportedOperationException) {
      false
    }
}
