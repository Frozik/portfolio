package io.github.frozik.smartdialer.probe.infrastructure

import android.telecom.Call
import android.telecom.InCallService

/** Telecom writes the row a moment after the call ends; these tries cover the usual moment and a slow one. */
private val ROW_TRIES_MS = listOf(3_000L, 10_000L, 30_000L)

/**
 * The probe's non-UI in-call service: it changes nothing about a call, only writes down when and
 * in what shape the caller's name reached the call's details.
 */
class NameProbeService : InCallService() {
  private val watched = mutableMapOf<Call, WatchedCall>()
  private lateinit var probe: Probe

  override fun onCreate() {
    super.onCreate()
    probe = Probe.of(this)
    ProbeWorker.handler.post(probe.reconciliation::run)
  }

  override fun onCallAdded(call: Call) {
    ProbeWorker.handler.post {
      watched[call] = WatchedCall(call, applicationContext, probe.journal, probe.salt).also(WatchedCall::start)
    }
  }

  override fun onCallRemoved(call: Call) {
    ProbeWorker.handler.post {
      watched.remove(call)?.finish()
      ROW_TRIES_MS.forEach { delay -> ProbeWorker.handler.postDelayed(probe.reconciliation::run, delay) }
    }
  }
}
