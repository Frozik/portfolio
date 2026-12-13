package io.github.frozik.smartdialer.testline

import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.telecom.DisconnectCause
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager

private const val ACTION_RING = "io.github.frozik.smartdialer.testline.RING"
private const val ACTION_END = "io.github.frozik.smartdialer.testline.END"
private const val DEFAULT_ACCOUNT = "testline"

/**
 * The tests' commands, from `adb shell am broadcast -n <pkg>/.TestlineCommands`:
 * RING (`--es number`, `--es name`, `--el name_after_ms`, `--ei number_presentation`,
 * `--ei name_presentation`, `--es account`, `--ez emergency_callback`) and END (`--es cause missed|remote`).
 */
class TestlineCommands : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      ACTION_RING -> ring(context, intent)

      ACTION_END -> {
        val cause = if (intent.getStringExtra("cause") == "remote") DisconnectCause.REMOTE else DisconnectCause.MISSED
        Handler(Looper.getMainLooper()).post {
          TestlineConnection.open.toList().forEach { it.end(cause) }
          TestlineConference.open.toList().forEach { it.end(cause) }
        }
      }
    }
  }

  private fun ring(context: Context, intent: Intent) {
    val scenario =
      RingScenario(
        number = intent.getStringExtra("number").orEmpty(),
        numberPresentation = intent.getIntExtra("number_presentation", TelecomManager.PRESENTATION_ALLOWED),
        name = intent.getStringExtra("name"),
        namePresentation = intent.getIntExtra("name_presentation", TelecomManager.PRESENTATION_ALLOWED),
        nameAfterMs = intent.getLongExtra("name_after_ms", 0),
        emergencyCallback = intent.getBooleanExtra("emergency_callback", false),
      )
    val account = PhoneAccountHandle(ComponentName(context, TestlineConnectionService::class.java), intent.getStringExtra("account") ?: DEFAULT_ACCOUNT)
    val extras =
      Bundle().apply {
        putParcelable(TelecomManager.EXTRA_INCOMING_CALL_ADDRESS, Uri.fromParts("tel", scenario.number, null))
        putBundle(TelecomManager.EXTRA_INCOMING_CALL_EXTRAS, scenario.toBundle())
      }
    context.getSystemService(TelecomManager::class.java).addNewIncomingCall(account, extras)
  }
}
