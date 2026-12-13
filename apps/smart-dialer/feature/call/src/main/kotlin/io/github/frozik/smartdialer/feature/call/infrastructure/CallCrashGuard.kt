package io.github.frozik.smartdialer.feature.call.infrastructure

import android.os.Process
import io.github.frozik.smartdialer.core.diagnostics.DiagnosticsJournal

/**
 * While a call lives, an uncaught exception must not raise the system's «app has stopped» dialog: it
 * keeps the process alive for minutes, and Telecom hands the call to the system's dialer only once
 * the process is gone. So the guard notes the crash and ends the process at once; outside a call the
 * system's own handler runs as usual.
 */
fun installCallCrashGuard(callsLive: () -> Boolean, journal: () -> DiagnosticsJournal) {
  val system = Thread.getDefaultUncaughtExceptionHandler()
  Thread.setDefaultUncaughtExceptionHandler { thread, error ->
    if (!callsLive()) {
      system?.uncaughtException(thread, error)
      return@setDefaultUncaughtExceptionHandler
    }
    try {
      journal().recordNow("crash-during-call", mapOf("error" to error.javaClass.name, "thread" to thread.name))
    } finally {
      Process.killProcess(Process.myPid())
    }
  }
}
