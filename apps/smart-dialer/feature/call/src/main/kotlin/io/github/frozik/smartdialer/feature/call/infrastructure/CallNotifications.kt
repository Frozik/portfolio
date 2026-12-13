package io.github.frozik.smartdialer.feature.call.infrastructure

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Person
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.provider.Settings
import io.github.frozik.smartdialer.feature.call.R
import io.github.frozik.smartdialer.feature.call.application.ANSWER_CALL_ID
import io.github.frozik.smartdialer.feature.call.application.CallNotice
import io.github.frozik.smartdialer.feature.call.application.IncomingStyle

/** The one id every call's notification is posted under: the foreground service covers only it. */
const val CALL_NOTICE_ID = 1

private const val INCOMING = "incoming_v1"
private const val RINGTONE = "incoming_ringtone_v1"
private const val SILENT = "incoming_silent_v1"
private const val QUIET = "incoming_quiet_v1"
private const val ONGOING = "ongoing_v1"

/** Builds the call's notification; [screen] is the call screen the full-screen intent opens. */
class CallNotifications(private val context: Context, private val screen: Intent) {
  private val manager = context.getSystemService(NotificationManager::class.java)

  fun ensureChannels() = manager.createNotificationChannels(
    listOf(
      silentChannel(INCOMING, R.string.call_channel_incoming, NotificationManager.IMPORTANCE_HIGH),
      ringtoneChannel(),
      silentChannel(SILENT, R.string.call_channel_silent, NotificationManager.IMPORTANCE_HIGH),
      silentChannel(QUIET, R.string.call_channel_quiet, NotificationManager.IMPORTANCE_LOW),
      silentChannel(ONGOING, R.string.call_channel_ongoing, NotificationManager.IMPORTANCE_DEFAULT),
    ),
  )

  /** [callStyle] off: the same content without the call style, for when the system refuses it. */
  fun build(notice: CallNotice, callStyle: Boolean = true): Notification {
    val caller = Person.Builder().setName(notice.number ?: context.getString(R.string.call_unknown_caller)).setImportant(true).build()
    val builder =
      Notification.Builder(context, channelOf(notice))
        .setSmallIcon(android.R.drawable.sym_call_incoming)
        .setCategory(Notification.CATEGORY_CALL)
        .setOngoing(true)
        .setContentIntent(screenIntent())
    return when (notice) {
      is CallNotice.Incoming -> {
        val text = if (notice.style == IncomingStyle.RINGING || notice.style == IncomingStyle.MODE_C) R.string.call_incoming else R.string.call_silent
        builder.setContentText(context.getString(text))
        if (notice.style == IncomingStyle.RINGING || notice.style == IncomingStyle.MODE_C) builder.setFullScreenIntent(screenIntent(), true)
        if (callStyle) builder.setStyle(Notification.CallStyle.forIncomingCall(caller, action(CallAction.DECLINE, notice.callId), answerIntent(notice.callId)))
        builder.setContentTitle(caller.name)
        builder.build().apply { if (notice.style == IncomingStyle.MODE_C) flags = flags or Notification.FLAG_INSISTENT }
      }

      is CallNotice.Ongoing -> {
        builder.setContentTitle(caller.name).setContentText(context.getString(if (notice.held) R.string.call_held else R.string.call_ongoing))
        if (callStyle) builder.setStyle(Notification.CallStyle.forOngoingCall(caller, action(CallAction.HANG_UP, notice.callId)))
        builder.build()
      }
    }
  }

  private fun channelOf(notice: CallNotice): String = when (notice) {
    is CallNotice.Ongoing -> ONGOING

    is CallNotice.Incoming ->
      when (notice.style) {
        IncomingStyle.RINGING -> INCOMING
        IncomingStyle.MODE_C -> RINGTONE
        IncomingStyle.SILENT -> SILENT
        IncomingStyle.SUPPRESSED -> QUIET
      }
  }

  private fun silentChannel(id: String, name: Int, importance: Int) = NotificationChannel(id, context.getString(name), importance).apply {
    setSound(null, null)
    enableVibration(false)
  }

  /** The Do Not Disturb mode that mutes calls lets a call's notification ring on this channel when the dialer's own sound may not. */
  private fun ringtoneChannel() = NotificationChannel(RINGTONE, context.getString(R.string.call_channel_ringtone), NotificationManager.IMPORTANCE_HIGH).apply {
    setSound(
      Settings.System.DEFAULT_RINGTONE_URI,
      AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build(),
    )
    enableVibration(true)
  }

  private fun screenIntent() = PendingIntent.getActivity(context, 0, screen, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

  /** «Answer» opens the call screen, which answers as it opens: the user lands on the call they took. */
  private fun answerIntent(callId: String) =
    PendingIntent.getActivity(context, 1, Intent(screen).putExtra(ANSWER_CALL_ID, callId), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

  private fun action(action: CallAction, callId: String) = PendingIntent.getBroadcast(
    context,
    action.ordinal,
    Intent(context, CallActionReceiver::class.java).setAction(action.name).putExtra(CALL_ID_EXTRA, callId),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
  )
}
