package io.github.frozik.smartdialer.feature.call.application

import io.github.frozik.smartdialer.feature.call.domain.BypassReason
import io.github.frozik.smartdialer.feature.call.domain.CallOutcome
import io.github.frozik.smartdialer.feature.call.domain.DeadlineKind
import io.github.frozik.smartdialer.feature.call.domain.GateAnswer
import io.github.frozik.smartdialer.feature.call.domain.IncomingFacts
import io.github.frozik.smartdialer.feature.call.domain.RingContext
import io.github.frozik.smartdialer.feature.call.domain.RingSound

/** Time since boot, deep sleep included: the one clock a call's deadlines are kept by. */
fun interface CallClock {
  fun elapsedMs(): Long
}

/** Runs a call's deadline on its own, whatever the filter, the database or the coroutines are busy with. */
interface DeadlineTimer {
  fun schedule(callId: String, atElapsedMs: Long, kind: DeadlineKind, fire: () -> Unit)

  fun cancel(callId: String, kind: DeadlineKind)
}

/** Keeps the processor awake while a call waits, silent, for the filter. */
interface WakeHold {
  fun hold(callId: String, forMs: Long)

  fun release(callId: String)
}

/** What the user asks of a call on the call screen; Telecom answers with the call's next state. */
interface UserCommands {
  fun hold()

  fun unhold()

  fun playDtmf(digit: Char)

  fun stopDtmf()

  /** The texts the phone offers to turn a ringing call down with; Telecom fills them in a moment after the call comes. */
  fun replies(): List<String>

  /** The SIMs an outgoing call waiting for one may go out through, by their names. */
  fun simChoices(): List<String>

  fun chooseSim(index: Int)

  /** Merges this call with the one it can be merged with: the network's conference, or Telecom's. */
  fun merge()
}

/** One call in Telecom, as far as its session commands it, and the user's commands besides. */
interface TelecomCall : UserCommands {
  fun ringContext(): RingContext

  fun reject(reply: String?)

  fun disconnect()

  fun answer()

  /** The user turned the call down: no «unwanted» mark, no reply. */
  fun decline()
}

/** What the phone plays for a ringing call; a silent call plays nothing. */
interface CallSound {
  /** Readies the caller's ringtone (the contact's own, else the phone's) while the filter decides, so ringing at the deadline reads nothing from disk. */
  fun prepare(callId: String, number: String?)

  fun ring(callId: String, sound: RingSound)

  fun stop(callId: String)

  fun release(callId: String)
}

/** The filter's answer about an incoming call, and the call's outcome once it ends. */
interface CallGate {
  suspend fun decide(callId: String, call: IncomingFacts, secondCall: Boolean): GateAnswer

  /** The call rings past the gate for [reason]: the gate only keeps it for its journal. */
  fun bypassed(callId: String, call: IncomingFacts, reason: BypassReason)

  /** Decides again from what the gate already gathered, without the caller's name: no I/O. */
  fun decideWithoutName(callId: String): GateAnswer

  /** Decides again now that the name came; null when the answer stays as it was. No I/O. */
  fun decideWithName(callId: String, callerName: String?): GateAnswer?

  fun release(callId: String, outcome: CallOutcome)
}

/** Facts about a call that are worth a diagnostics line but change nothing about it. */
interface CallNotes {
  fun volumeWhileChecking(callId: String)

  /** The caller's name reached the call's details [afterMs] after the call reached the dialer. */
  fun nameArrived(callId: String, afterMs: Long)
}

/** Whether the call screen is on the display: a call with no screen to show leaves without «call ended». */
fun interface CallScreenPresence {
  fun visible(): Boolean
}

class CallPorts(val clock: CallClock, val timer: DeadlineTimer, val wake: WakeHold, val sound: CallSound, val gate: CallGate, val notes: CallNotes, val screen: CallScreenPresence)

/** The caller's photo from the contacts, encoded as stored; null with no contact, no photo, or no permission. */
fun interface CallerFaces {
  suspend fun faceOf(number: String): ByteArray?
}

/** The extra of the call screen's intent that answers the call with this id as the screen opens. */
const val ANSWER_CALL_ID = "answer_call_id"
