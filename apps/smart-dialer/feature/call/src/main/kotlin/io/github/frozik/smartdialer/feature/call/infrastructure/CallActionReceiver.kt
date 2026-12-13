package io.github.frozik.smartdialer.feature.call.infrastructure

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

internal const val CALL_ID_EXTRA = "call_id"

internal enum class CallAction {
  DECLINE,
  HANG_UP,
}

/** The call notification's buttons; only the dialer's own pending intents reach it. */
class CallActionReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val sessions = (context.applicationContext as CallSessionsOwner).callSessions
    val call = intent.getStringExtra(CALL_ID_EXTRA)?.let(sessions::telecomOf) ?: return
    when (CallAction.entries.firstOrNull { it.name == intent.action }) {
      CallAction.DECLINE -> call.decline()
      CallAction.HANG_UP -> call.disconnect()
      null -> Unit
    }
  }
}
