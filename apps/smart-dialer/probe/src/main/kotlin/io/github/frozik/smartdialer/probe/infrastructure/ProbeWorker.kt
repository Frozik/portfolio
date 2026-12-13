package io.github.frozik.smartdialer.probe.infrastructure

import android.os.Handler
import android.os.HandlerThread

/**
 * The one thread the probe writes and reads on: calls, the journal and the call log never race,
 * and a row looked up after the call outlives the service's unbinding while the process lives.
 */
internal object ProbeWorker {
  private val thread = HandlerThread("name-probe").apply { start() }
  val handler = Handler(thread.looper)
}
