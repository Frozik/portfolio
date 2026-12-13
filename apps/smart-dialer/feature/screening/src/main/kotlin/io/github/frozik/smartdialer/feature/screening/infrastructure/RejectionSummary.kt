package io.github.frozik.smartdialer.feature.screening.infrastructure

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import io.github.frozik.smartdialer.feature.screening.R
import io.github.frozik.smartdialer.feature.screening.application.RejectionNotifier

/** What the dialer's main screen is asked to do by the summary: open the filter. */
const val OPEN_FILTER = "io.github.frozik.smartdialer.action.OPEN_FILTER"

private const val CHANNEL = "filter_rejections_v1"
private const val NOTICE_ID = 3
private const val COUNT = "count"

/**
 * One quiet notification for the calls the filter turned away since the user last looked: the count,
 * a tap opens the filter. Kept in device-protected storage, so a rejection before the first unlock
 * counts too.
 */
class RejectionSummary(context: Context) : RejectionNotifier {
  private val app = context.applicationContext
  private val prefs = app.createDeviceProtectedStorageContext().getSharedPreferences("filter_rejections", Context.MODE_PRIVATE)
  private val manager get() = app.getSystemService(NotificationManager::class.java)

  override fun rejected() {
    val count = prefs.getInt(COUNT, 0) + 1
    prefs.edit().putInt(COUNT, count).apply()
    manager.createNotificationChannel(NotificationChannel(CHANNEL, app.getString(R.string.filter_rejections_channel), NotificationManager.IMPORTANCE_LOW))
    val open = PendingIntent.getActivity(app, 0, Intent(OPEN_FILTER).setPackage(app.packageName), PendingIntent.FLAG_IMMUTABLE)
    val notice =
      Notification.Builder(app, CHANNEL)
        .setSmallIcon(android.R.drawable.ic_menu_close_clear_cancel)
        .setContentTitle(app.resources.getQuantityString(R.plurals.filter_rejected_calls, count, count))
        .setContentText(app.getString(R.string.filter_rejections_open))
        .setContentIntent(open)
        .setAutoCancel(true)
        .setShowWhen(true)
        .build()
    manager.notify(NOTICE_ID, notice)
  }

  override fun seen() {
    prefs.edit().remove(COUNT).apply()
    manager.cancel(NOTICE_ID)
  }

  /** How many rejections the summary counts now: what the test build reports. */
  fun count(): Int = prefs.getInt(COUNT, 0)
}
