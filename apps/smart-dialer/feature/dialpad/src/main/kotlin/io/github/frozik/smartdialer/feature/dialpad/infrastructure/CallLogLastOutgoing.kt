package io.github.frozik.smartdialer.feature.dialpad.infrastructure

import android.content.Context
import android.provider.CallLog
import io.github.frozik.smartdialer.feature.dialpad.application.LastOutgoing

class CallLogLastOutgoing(private val context: Context) : LastOutgoing {
  override suspend fun number(): String? = try {
    CallLog.Calls.getLastOutgoingCall(context).takeIf { it.isNotEmpty() }
  } catch (refused: SecurityException) {
    null
  }
}
