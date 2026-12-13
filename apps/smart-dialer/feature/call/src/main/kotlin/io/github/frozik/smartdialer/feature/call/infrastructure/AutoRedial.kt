package io.github.frozik.smartdialer.feature.call.infrastructure

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.SystemClock
import android.telecom.DisconnectCause
import android.telecom.TelecomManager
import android.util.Log
import io.github.frozik.smartdialer.feature.call.R
import io.github.frozik.smartdialer.feature.call.domain.Unanswered
import io.github.frozik.smartdialer.feature.call.domain.nextTryInMs

private const val REDIAL_TAG = "SmartDialerRedial"
private const val CHANNEL = "redial_v1"
private const val NOTICE_ID = 4
private const val TRY = "io.github.frozik.smartdialer.call.REDIAL_TRY"
private const val CANCEL = "io.github.frozik.smartdialer.call.REDIAL_CANCEL"
private const val NUMBER = "number"

/** A redial left this long ago is over: the next unanswered call starts afresh. */
private const val SESSION_MS = 60 * 60 * 1000L

/**
 * Auto-redial between tries: no call, no service, no screen — a system alarm keeps the time, the
 * notification shows the wait and cancels it. The tries made so far are kept per number in
 * device-protected preferences, so a process killed between tries counts on.
 */
class AutoRedial(private val context: Context) {
  private val tries = context.createDeviceProtectedStorageContext().getSharedPreferences("auto_redial", Context.MODE_PRIVATE)

  /** An outgoing call to [number] ended unanswered with Telecom's [cause]. */
  fun unanswered(number: Uri, cause: Int) {
    val key = number.schemeSpecificPart
    val startedAt = tries.getLong("$key.at", 0)
    val triesMade = if (System.currentTimeMillis() - startedAt < SESSION_MS) tries.getInt(key, 0) else 0
    val reason =
      when (cause) {
        DisconnectCause.BUSY -> Unanswered.BUSY
        DisconnectCause.ERROR -> Unanswered.NETWORK
        else -> Unanswered.OTHER
      }
    val waitMs = nextTryInMs(reason, triesMade) ?: return cancel()
    tries.edit().putInt(key, triesMade + 1).putLong("$key.at", if (triesMade == 0) System.currentTimeMillis() else startedAt).apply()
    context.getSystemService(AlarmManager::class.java)?.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + waitMs, pending(TRY, number))
    show(number, waitMs, triesMade + 1)
  }

  /** The call was answered, or the user hung up or cancelled: no more tries, the count starts afresh. */
  fun cancel() {
    tries.edit().clear().apply()
    context.getSystemService(AlarmManager::class.java)?.cancel(pending(TRY, null))
    context.getSystemService(NotificationManager::class.java)?.cancel(NOTICE_ID)
  }

  internal fun tryNow(number: Uri) {
    context.getSystemService(NotificationManager::class.java)?.cancel(NOTICE_ID)
    try {
      context.getSystemService(TelecomManager::class.java).placeCall(number, Bundle())
    } catch (refused: SecurityException) {
      Log.w(REDIAL_TAG, "not the phone app any more: no redial", refused)
    }
  }

  private fun show(number: Uri, waitMs: Long, tryNumber: Int) {
    val manager = context.getSystemService(NotificationManager::class.java) ?: return
    manager.createNotificationChannel(NotificationChannel(CHANNEL, context.getString(R.string.redial_channel), NotificationManager.IMPORTANCE_LOW))
    val notice =
      Notification.Builder(context, CHANNEL)
        .setSmallIcon(android.R.drawable.ic_menu_call)
        .setContentTitle(context.getString(R.string.redial_title, number.schemeSpecificPart))
        .setContentText(context.getString(R.string.redial_text, tryNumber))
        .setWhen(System.currentTimeMillis() + waitMs)
        .setUsesChronometer(true)
        .setChronometerCountDown(true)
        .setOngoing(true)
        .addAction(Notification.Action.Builder(null, context.getString(R.string.redial_cancel), pending(CANCEL, number)).build())
        .build()
    manager.notify(NOTICE_ID, notice)
  }

  /**
   * The alarm's and the button's intent. The number rides as an extra, not as the intent's data: an
   * alarm is found to be cancelled by an equal intent, and extras do not count in that.
   */
  private fun pending(action: String, number: Uri?) = PendingIntent.getBroadcast(
    context,
    0,
    Intent(context, AutoRedialReceiver::class.java).setAction(action).putExtra(NUMBER, number?.schemeSpecificPart),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
  )
}

/** The alarm's tries and the notification's «Cancel»; not exported: only the dialer's own alarm and notification reach it. */
class AutoRedialReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val redial = AutoRedial(context)
    when (intent.action) {
      TRY -> intent.getStringExtra(NUMBER)?.let { redial.tryNow(Uri.fromParts("tel", it, null)) }
      CANCEL -> redial.cancel()
    }
  }
}
