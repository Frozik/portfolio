package io.github.frozik.smartdialer.core.phone

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Every outgoing call Telecom places, the ones the dialer never sees too: the lock screen's
 * emergency keypad, an assistant, a car. An emergency one leaves its mark, before the first unlock as well.
 */
class OutgoingCallsReceiver : BroadcastReceiver() {
  @Suppress("DEPRECATION")
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != Intent.ACTION_NEW_OUTGOING_CALL) return
    val number = intent.getStringExtra(Intent.EXTRA_PHONE_NUMBER) ?: return
    if (TelephonyEmergencyNumbers(context).isEmergency(number)) EmergencyMarks(context).record(MarkSource.ELSEWHERE)
  }
}
