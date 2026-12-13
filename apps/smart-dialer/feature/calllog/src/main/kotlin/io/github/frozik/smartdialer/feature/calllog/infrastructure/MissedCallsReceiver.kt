package io.github.frozik.smartdialer.feature.calllog.infrastructure

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.telecom.TelecomManager
import android.util.Log
import io.github.frozik.smartdialer.feature.calllog.application.MissedCallsAlert
import io.github.frozik.smartdialer.feature.calllog.domain.TelecomCount
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

internal const val CALL_BACK = "io.github.frozik.smartdialer.calllog.CALL_BACK"

/** The process's missed-call notification, handed in by the app's composition root. */
interface MissedCallsOwner {
  val missedCalls: MissedCallsAlert
}

/**
 * Telecom's word that missed calls wait (the default dialer shows the notification, not Telecom),
 * the end of the boot — the log opens once the phone is unlocked — and the notification's «Call
 * back». Anyone may send the first: it only makes the dialer read its log again, or before the
 * first unlock show the count it carries.
 */
class MissedCallsReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      TelecomManager.ACTION_SHOW_MISSED_CALLS_NOTIFICATION -> {
        val told = TelecomCount(intent.getIntExtra(TelecomManager.EXTRA_NOTIFICATION_COUNT, 0), intent.getStringExtra(TelecomManager.EXTRA_NOTIFICATION_PHONE_NUMBER))
        refresh(context, told)
      }

      Intent.ACTION_BOOT_COMPLETED -> refresh(context, told = null)
    }
  }

  private fun refresh(context: Context, told: TelecomCount?) {
    val alert = (context.applicationContext as MissedCallsOwner).missedCalls
    val pending = goAsync()
    CoroutineScope(Dispatchers.Main).launch {
      try {
        alert.refresh(told)
      } finally {
        pending.finish()
      }
    }
  }
}
