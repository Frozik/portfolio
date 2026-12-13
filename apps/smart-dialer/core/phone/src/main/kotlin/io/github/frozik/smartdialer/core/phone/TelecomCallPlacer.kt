package io.github.frozik.smartdialer.core.phone

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.telecom.TelecomManager
import android.util.Log

private const val LOG_TAG = "SmartDialerPhone"

/**
 * The one way the dialer places a call: through Telecom, which asks for a SIM or dials, and the
 * in-call service takes it from there. An emergency number is marked first, then placed at once:
 * the phone's own dialer draws that call. Without the dialer role (the user kept the phone's
 * dialer) the number goes to that dialer instead, which calls it.
 */
class TelecomCallPlacer(private val context: Context, private val emergency: EmergencyNumbers, private val marks: EmergencyMarks) {
  fun place(number: String) {
    if (emergency.isEmergency(number)) marks.record(MarkSource.DIALER)
    val telecom = context.getSystemService(TelecomManager::class.java)
    val uri = Uri.fromParts("tel", number, null)
    try {
      telecom.placeCall(uri, Bundle())
    } catch (refused: SecurityException) {
      Log.i(LOG_TAG, "not the phone app: the number goes to the phone's own dialer", refused)
      context.startActivity(Intent(Intent.ACTION_DIAL, uri).setPackage(telecom.systemDialerPackage).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
  }
}
