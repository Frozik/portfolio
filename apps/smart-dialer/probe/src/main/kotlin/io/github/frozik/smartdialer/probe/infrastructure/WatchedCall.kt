package io.github.frozik.smartdialer.probe.infrastructure

import android.content.Context
import android.os.SystemClock
import android.telecom.Call
import io.github.frozik.smartdialer.probe.domain.DetailsSnapshot
import java.security.SecureRandom

private const val CALL_ID_BYTES = 4

/** One call as the probe follows it: when it was added, each change of its name traits, its states and its end. */
internal class WatchedCall(private val call: Call, private val context: Context, private val journal: ProbeJournal, private val salt: ByteArray) {
  private val id = ByteArray(CALL_ID_BYTES).also(SecureRandom()::nextBytes).joinToString("") { "%02x".format(it) }
  private val created = call.details.creationTimeMillis
  private val addedAt = SystemClock.elapsedRealtime()
  private var snapshot = DetailsSnapshot.of(call.details.reading(), salt)
  private var state = call.details.state
  private var ringingMs: Long? = null

  private val callback =
    object : Call.Callback() {
      override fun onDetailsChanged(call: Call, details: Call.Details) = detailsChanged(details)

      override fun onStateChanged(call: Call, state: Int) = stateChanged(state)
    }

  fun start() {
    val details = call.details
    journal.event(
      id,
      "added",
      linkedMapOf<String, Any>(
        "t" to sinceCreated(),
        "created" to created,
        "dir" to direction(details.callDirection),
        "state" to stateName(state),
      ) + simTraits(context, details.accountHandle) + snapshot.fields,
    )
    call.registerCallback(callback, ProbeWorker.handler)
  }

  fun finish() {
    call.unregisterCallback(callback)
    journal.event(id, "removed", mapOf("t" to sinceCreated()))
  }

  private fun detailsChanged(details: Call.Details) {
    val next = DetailsSnapshot.of(details.reading(), salt)
    val changed = next.changedSince(snapshot)
    snapshot = next
    if (changed.isEmpty()) return
    journal.event(id, "details", linkedMapOf<String, Any>("t" to sinceCreated(), "changed" to changed.joinToString(",")) + next.fields.filterKeys { it in changed })
  }

  private fun stateChanged(next: Int) {
    if (state == Call.STATE_RINGING && next != Call.STATE_RINGING) ringingMs = SystemClock.elapsedRealtime() - addedAt
    state = next
    val fields = linkedMapOf<String, Any>("t" to sinceCreated(), "state" to stateName(next))
    ringingMs?.let { fields["ringing_ms"] = it }
    if (next == Call.STATE_DISCONNECTED) {
      val cause = call.details.disconnectCause
      fields["cause"] = cause.code
      cause.reason?.let { fields["reason"] = it }
    }
    journal.event(id, "state", fields)
  }

  private fun sinceCreated(): Long = System.currentTimeMillis() - created

  private fun direction(direction: Int): String = when (direction) {
    Call.Details.DIRECTION_INCOMING -> "in"
    Call.Details.DIRECTION_OUTGOING -> "out"
    else -> "unknown"
  }

  private fun stateName(state: Int): String = when (state) {
    Call.STATE_NEW -> "NEW"
    Call.STATE_RINGING -> "RINGING"
    Call.STATE_DIALING -> "DIALING"
    Call.STATE_CONNECTING -> "CONNECTING"
    Call.STATE_SELECT_PHONE_ACCOUNT -> "SELECT_PHONE_ACCOUNT"
    Call.STATE_ACTIVE -> "ACTIVE"
    Call.STATE_HOLDING -> "HOLDING"
    Call.STATE_PULLING_CALL -> "PULLING_CALL"
    Call.STATE_AUDIO_PROCESSING -> "AUDIO_PROCESSING"
    Call.STATE_SIMULATED_RINGING -> "SIMULATED_RINGING"
    Call.STATE_DISCONNECTING -> "DISCONNECTING"
    Call.STATE_DISCONNECTED -> "DISCONNECTED"
    else -> "STATE_$state"
  }
}
