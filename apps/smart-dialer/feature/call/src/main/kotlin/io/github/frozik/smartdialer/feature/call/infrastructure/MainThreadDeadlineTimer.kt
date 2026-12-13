package io.github.frozik.smartdialer.feature.call.infrastructure

import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import io.github.frozik.smartdialer.feature.call.application.CallClock
import io.github.frozik.smartdialer.feature.call.application.DeadlineTimer
import io.github.frozik.smartdialer.feature.call.domain.DeadlineKind

val SystemCallClock = CallClock(SystemClock::elapsedRealtime)

/**
 * Deadlines on the main looper, apart from every executor a stuck filter could hold. The looper
 * counts uptime, which stands still in deep sleep: the wakelock keeps it running while a call waits,
 * and the session catches a late deadline up on its next event.
 */
class MainThreadDeadlineTimer(private val handler: Handler = Handler(Looper.getMainLooper())) : DeadlineTimer {
  private val armed = mutableMapOf<Pair<String, DeadlineKind>, Runnable>()

  override fun schedule(callId: String, atElapsedMs: Long, kind: DeadlineKind, fire: () -> Unit) {
    cancel(callId, kind)
    val key = callId to kind
    val runnable = Runnable {
      armed.remove(key)
      fire()
    }
    armed[key] = runnable
    handler.postAtTime(runnable, SystemClock.uptimeMillis() + (atElapsedMs - SystemClock.elapsedRealtime()).coerceAtLeast(0))
  }

  override fun cancel(callId: String, kind: DeadlineKind) {
    armed.remove(callId to kind)?.let(handler::removeCallbacks)
  }
}
