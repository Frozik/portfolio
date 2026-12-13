package io.github.frozik.smartdialer.feature.call.application

import io.github.frozik.smartdialer.feature.call.domain.RingSound
import io.github.frozik.smartdialer.feature.call.domain.SessionPhase

/** How an incoming call's notification behaves: who sounds, and whether it takes the screen. */
enum class IncomingStyle {
  /** The dialer plays the ringtone; the notification takes the screen. */
  RINGING,

  /** Do Not Disturb mutes the dialer's sound: the notification itself rings, on the ringtone's channel. */
  MODE_C,

  /** No sound; a heads-up, never the full screen. */
  SILENT,

  /** Do Not Disturb holds the call back: a quiet notification, no heads-up. */
  SUPPRESSED,
}

/** The one notification the dialer shows while calls live: what it is about, and how it behaves. */
sealed interface CallNotice {
  val callId: String
  val number: String?

  data class Incoming(override val callId: String, override val number: String?, val style: IncomingStyle) : CallNotice

  data class Ongoing(override val callId: String, override val number: String?, val held: Boolean) : CallNotice
}

/**
 * The notice the calls make: a call that rings wins over one being talked on; a call the filter
 * still checks, or one that has ended, shows nothing.
 */
fun noticeOf(calls: List<CallView>): CallNotice? = calls.firstNotNullOfOrNull(::incomingNotice) ?: calls.firstNotNullOfOrNull(::ongoingNotice)

private fun incomingNotice(call: CallView): CallNotice? = when (val phase = call.phase) {
  is SessionPhase.Ringing -> CallNotice.Incoming(call.id, call.number, if (phase.sound == RingSound.MODE_C) IncomingStyle.MODE_C else IncomingStyle.RINGING)
  is SessionPhase.Silent -> CallNotice.Incoming(call.id, call.number, if (phase.suppressedByDnd) IncomingStyle.SUPPRESSED else IncomingStyle.SILENT)
  else -> null
}

private fun ongoingNotice(call: CallView): CallNotice? = when (call.phase) {
  is SessionPhase.AwaitingSim, SessionPhase.Dialing, SessionPhase.Active, SessionPhase.Disconnecting -> CallNotice.Ongoing(call.id, call.number, held = false)
  SessionPhase.Held -> CallNotice.Ongoing(call.id, call.number, held = true)
  else -> null
}
