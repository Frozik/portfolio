package io.github.frozik.smartdialer.feature.call.infrastructure

import android.app.UiModeManager
import android.content.Context
import android.content.res.Configuration
import android.telecom.TelecomManager
import android.telephony.TelephonyCallback
import android.telephony.TelephonyManager
import android.util.Log
import io.github.frozik.smartdialer.feature.call.application.SystemCalls
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow

/** Telecom's count of the phone's calls; without the phone-state permission there is nothing to tell, and no call is shown. */
class TelecomSystemCalls(private val context: Context) : SystemCalls {
  private val telecom get() = context.getSystemService(TelecomManager::class.java)

  override fun live(): Flow<Boolean> = callbackFlow {
    val telephony = context.getSystemService(TelephonyManager::class.java)
    val listener =
      object : TelephonyCallback(), TelephonyCallback.CallStateListener {
        override fun onCallStateChanged(state: Int) {
          trySend(callOn())
        }
      }
    try {
      telephony.registerTelephonyCallback(context.mainExecutor, listener)
    } catch (refused: SecurityException) {
      Log.i(LOG_TAG, "no phone-state permission: calls elsewhere are not shown", refused)
      send(false)
      awaitClose()
      return@callbackFlow
    }
    send(callOn())
    awaitClose { telephony.unregisterTelephonyCallback(listener) }
  }

  override fun open() {
    try {
      telecom.showInCallScreen(false)
    } catch (refused: SecurityException) {
      Log.w(LOG_TAG, "no phone-state permission: the call screen cannot be brought up", refused)
    }
  }

  private fun callOn(): Boolean {
    val carMode = context.getSystemService(UiModeManager::class.java).currentModeType == Configuration.UI_MODE_TYPE_CAR
    return !carMode && try {
      telecom.isInManagedCall
    } catch (_: SecurityException) {
      false
    }
  }
}
