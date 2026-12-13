package io.github.frozik.smartdialer.feature.calllog.infrastructure

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.telephony.PhoneNumberUtils
import io.github.frozik.smartdialer.feature.calllog.R
import io.github.frozik.smartdialer.feature.calllog.application.MissedNotifier
import io.github.frozik.smartdialer.feature.calllog.domain.MissedNotice
import java.util.Locale

private const val CHANNEL = "missed_v1"
internal const val MISSED_NOTICE_ID = 2

/** What the dialer's main screen is asked to do by «To group…»: show the groups for the number in [TO_GROUP_NUMBER]. */
const val TO_GROUP = "io.github.frozik.smartdialer.action.TO_GROUP"
const val TO_GROUP_NUMBER = "number"

private const val TO_GROUP_REQUEST = 1
private const val REMIND_REQUEST = 2

/** The missed-call notification as Google's dialer posts it: the caller, «Call back» and «Message»; a tap opens the log. */
class MissedNotifications(private val context: Context) : MissedNotifier {
  private val manager = context.getSystemService(NotificationManager::class.java)

  override fun show(notice: MissedNotice) {
    manager.createNotificationChannel(NotificationChannel(CHANNEL, context.getString(R.string.missed_channel), NotificationManager.IMPORTANCE_DEFAULT))
    val builder =
      Notification.Builder(context, CHANNEL)
        .setSmallIcon(android.R.drawable.stat_notify_missed_call)
        .setCategory(Notification.CATEGORY_MISSED_CALL)
        .setAutoCancel(true)
        .setShowWhen(true)
        .setContentIntent(PendingIntent.getActivity(context, 0, openLog(), PendingIntent.FLAG_IMMUTABLE))
    when (notice) {
      is MissedNotice.Several -> builder.setContentTitle(context.resources.getQuantityString(R.plurals.missed_calls, notice.count, notice.count))

      is MissedNotice.One -> {
        val caller = notice.name ?: notice.number?.let { PhoneNumberUtils.formatNumber(it, Locale.getDefault().country) ?: it } ?: context.getString(R.string.missed_unknown)
        builder.setContentTitle(caller).setContentText(context.resources.getQuantityString(R.plurals.missed_calls, notice.count, notice.count))
        notice.number?.let { number ->
          builder.addAction(Notification.Action.Builder(null, context.getString(R.string.missed_call_back), callBack(number)).build())
          builder.addAction(Notification.Action.Builder(null, context.getString(R.string.missed_message), message(number)).build())
          val third = if (notice.name ==
            null
          ) {
            Notification.Action.Builder(null, context.getString(R.string.missed_to_group), toGroup(number))
          } else {
            Notification.Action.Builder(null, context.getString(R.string.missed_remind), remind(number, caller))
          }
          builder.addAction(third.build())
        }
      }
    }
    manager.notify(MISSED_NOTICE_ID, builder.build())
  }

  override fun withdraw() = manager.cancel(MISSED_NOTICE_ID)

  /**
   * The dialer's start screen, resolved when the user taps: before the first unlock the package
   * manager hides the screen, which only opens once the phone is unlocked, so it is not looked up here.
   */
  private fun openLog(): Intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setPackage(context.packageName)

  private fun callBack(number: String) = PendingIntent.getBroadcast(
    context,
    0,
    Intent(context, MissedCallActions::class.java).setAction(CALL_BACK).setData(Uri.fromParts("tel", number, null)),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
  )

  /** A stranger's number into one of the filter's groups, from the dialer's sheet. */
  private fun toGroup(number: String) = PendingIntent.getActivity(
    context,
    TO_GROUP_REQUEST,
    Intent(TO_GROUP).setPackage(context.packageName).putExtra(TO_GROUP_NUMBER, number),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
  )

  /** «Remind me in an hour»: the call back put off, the notification away meanwhile. */
  private fun remind(number: String, caller: String) = PendingIntent.getBroadcast(
    context,
    REMIND_REQUEST,
    Intent(context, MissedCallActions::class.java).setAction(REMIND).setData(Uri.fromParts("tel", number, null)).putExtra(REMIND_CALLER, caller),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
  )

  private fun message(number: String) = PendingIntent.getActivity(
    context,
    0,
    Intent(Intent.ACTION_SENDTO, Uri.fromParts("smsto", number, null)),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
  )
}
