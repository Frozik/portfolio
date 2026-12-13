package io.github.frozik.smartdialer.feature.call.infrastructure

import android.content.Context
import android.os.PowerManager
import io.github.frozik.smartdialer.feature.call.application.WakeHold

private const val TAG = "sd:delayed"

/** One partial wakelock per waiting call, with a timeout, so a lost release cannot drain the battery. */
class PowerWakeHold(context: Context) : WakeHold {
  private val power = context.getSystemService(PowerManager::class.java)
  private val held = mutableMapOf<String, PowerManager.WakeLock>()

  override fun hold(callId: String, forMs: Long) {
    val lock = held.getOrPut(callId) { power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, TAG).apply { setReferenceCounted(false) } }
    lock.acquire(forMs)
  }

  override fun release(callId: String) {
    held.remove(callId)?.takeIf { it.isHeld }?.release()
  }
}
