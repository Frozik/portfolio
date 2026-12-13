package io.github.frozik.smartdialer.feature.calllog.infrastructure

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.SystemClock
import io.github.frozik.smartdialer.feature.calllog.R

internal const val REMIND = "io.github.frozik.smartdialer.calllog.REMIND"
internal const val REMIND_NOW = "io.github.frozik.smartdialer.calllog.REMIND_NOW"
internal const val REMIND_CALLER = "caller"

/** «Remind me in an hour», as ColorOS offers it: about an hour; Android may move it a little to save the battery. */
private const val REMIND_AFTER_MS = 60 * 60 * 1000L
private const val CHANNEL = "reminders_v1"

/** A missed call put off for later: an alarm in an hour, then a notification to call back. */
internal class CallBackReminders(private val context: Context) {
  fun schedule(number: Uri, caller: String) {
    val alarms = context.getSystemService(AlarmManager::class.java) ?: return
    alarms.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + REMIND_AFTER_MS, due(number, caller))
    context.getSystemService(NotificationManager::class.java)?.cancel(MISSED_NOTICE_ID)
  }

  fun remind(number: Uri, caller: String) {
    val manager = context.getSystemService(NotificationManager::class.java) ?: return
    manager.createNotificationChannel(NotificationChannel(CHANNEL, context.getString(R.string.reminders_channel), NotificationManager.IMPORTANCE_DEFAULT))
    val callBack =
      PendingIntent.getBroadcast(context, number.hashCode(), Intent(context, MissedCallActions::class.java).setAction(CALL_BACK).setData(number), PendingIntent.FLAG_IMMUTABLE)
    val notice =
      Notification.Builder(context, CHANNEL)
        .setSmallIcon(android.R.drawable.stat_notify_missed_call)
        .setContentTitle(context.getString(R.string.reminder_title, caller))
        .setContentText(context.getString(R.string.reminder_text))
        .setAutoCancel(true)
        .setContentIntent(callBack)
        .addAction(Notification.Action.Builder(null, context.getString(R.string.missed_call_back), callBack).build())
        .build()
    manager.notify(number.toString(), 0, notice)
  }

  private fun due(number: Uri, caller: String) = PendingIntent.getBroadcast(
    context,
    number.hashCode(),
    Intent(context, MissedCallActions::class.java).setAction(REMIND_NOW).setData(number).putExtra(REMIND_CALLER, caller),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
  )
}
