package io.github.frozik.smartdialer.feature.calllog.infrastructure

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.telecom.TelecomManager
import android.util.Log

private const val LOG_TAG = "SmartDialerMissed"

/**
 * What the missed-call notifications' buttons do: call back, put the call back off for an hour, and
 * remind of it then. Not exported: only the dialer's own notifications and alarms reach it, so no
 * other app can make the dialer place a call.
 */
class MissedCallActions : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val number = intent.data ?: return
    when (intent.action) {
      CALL_BACK -> callBack(context, number)
      REMIND -> CallBackReminders(context).schedule(number, intent.getStringExtra(REMIND_CALLER).orEmpty())
      REMIND_NOW -> CallBackReminders(context).remind(number, intent.getStringExtra(REMIND_CALLER).orEmpty())
    }
  }

  private fun callBack(context: Context, number: Uri) {
    try {
      context.getSystemService(TelecomManager::class.java).placeCall(number, Bundle())
    } catch (refused: SecurityException) {
      Log.w(LOG_TAG, "not the phone app any more: no call back", refused)
    }
  }
}
