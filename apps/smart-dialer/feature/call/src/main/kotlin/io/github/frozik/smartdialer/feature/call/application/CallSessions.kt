package io.github.frozik.smartdialer.feature.call.application

import io.github.frozik.smartdialer.feature.call.domain.CallEnvironment
import io.github.frozik.smartdialer.feature.call.domain.CallEvent
import io.github.frozik.smartdialer.feature.call.domain.CallSession
import io.github.frozik.smartdialer.feature.call.domain.GateAnswer
import io.github.frozik.smartdialer.feature.call.domain.IncomingFacts
import io.github.frozik.smartdialer.feature.call.domain.SessionPhase
import io.github.frozik.smartdialer.feature.call.domain.Transition
import io.github.frozik.smartdialer.feature.call.domain.Verdict
import io.github.frozik.smartdialer.feature.call.domain.bypassFor
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

/** A call as the screens see it: its session's phase, and what Telecom says about it that may be shown. */
data class CallView(val id: String, val phase: SessionPhase, val number: String?, val details: CallDetails = CallDetails(number, nameKnown = false)) {
  val numberShown get() = number != null
}

/**
 * What Telecom's details say about a call at the moment: the number when it may be shown, the name
 * the network or the contacts give, since when the call is connected (wall clock), whether it can
 * be put on hold or merged with another, and its place in a conference.
 */
data class CallDetails(
  val number: String?,
  val nameKnown: Boolean,
  val name: String? = null,
  /** The network's display name alone, the address book's left out: what a name rule reads. */
  val callerName: String? = null,
  val connectedAtWallMs: Long? = null,
  val canHold: Boolean = false,
  val canMerge: Boolean = false,
  val conference: Conference = Conference.NONE,
)

/** Whether a call is a conference, one of a conference's calls, or neither. */
enum class Conference {
  NONE,
  HOST,
  MEMBER,
}

enum class UnscreenedStart {
  CHOOSING_SIM,
  DIALLING,

  /** Telecom's next state settles it: active, held or ending. */
  TALKING,
}

private val TALKING = setOf(SessionPhase.Dialing, SessionPhase.Active, SessionPhase.Held, SessionPhase.Disconnecting)

private data class LiveCall(val telecom: TelecomCall, val session: CallSession, val details: CallDetails, val addedAtMs: Long)

/**
 * Every call Telecom handed the dialer, each run by its [CallSession]: events go in, the session's
 * effects come out through the ports. Everything runs on one thread — the main one, where Telecom's
 * callbacks and the deadline timer arrive — so events are queued and handled one at a time, and an
 * effect that raises an event never re-enters a transition.
 */
class CallSessions(private val ports: CallPorts, private val scope: CoroutineScope) {
  private val live = linkedMapOf<String, LiveCall>()
  private val pending = ArrayDeque<Pair<String, CallEvent>>()
  private var draining = false
  private val effects = CallEffects(ports, raise = ::on, forget = { live.remove(it) })
  private val shown = MutableStateFlow<List<CallView>>(emptyList())
  val calls: StateFlow<List<CallView>> = shown.asStateFlow()

  fun incoming(id: String, telecom: TelecomCall, call: IncomingFacts) {
    val secondCall = live.values.any { it.session.phase !is SessionPhase.Disconnected && it.session.phase != SessionPhase.Ended }
    val now = ports.clock.elapsedMs()
    ports.sound.prepare(id, call.number)
    start(id, telecom, CallDetails(call.number, call.nameKnown), CallSession.incoming(now, call.hfpConnected))
    val bypass = bypassFor(call)
    if (bypass != null) {
      on(id, CallEvent.GateAnswered(GateAnswer.Final(Verdict.Pass)))
      ports.gate.bypassed(id, call, bypass)
      return
    }
    scope.launch {
      val answer = ports.gate.decide(id, call, secondCall)
      on(id, CallEvent.GateAnswered(answer))
    }
  }

  /** A call the dialer does not screen: one the user places, or one already talked on when Telecom hands it over. */
  fun unscreened(id: String, telecom: TelecomCall, details: CallDetails, start: UnscreenedStart) {
    val started =
      when (start) {
        UnscreenedStart.CHOOSING_SIM -> CallSession.outgoing(ports.clock.elapsedMs(), choosingSim = true)
        UnscreenedStart.DIALLING -> CallSession.outgoing(ports.clock.elapsedMs(), choosingSim = false)
        UnscreenedStart.TALKING -> CallSession.ongoing()
      }
    start(id, telecom, details, started)
  }

  /** The call in Telecom, for the user's own commands: Telecom answers with the call's next state. */
  fun telecomOf(id: String): TelecomCall? = live[id]?.telecom

  fun on(id: String, event: CallEvent) {
    pending.addLast(id to event)
    if (draining) return
    draining = true
    try {
      while (pending.isNotEmpty()) {
        val (callId, next) = pending.removeFirst()
        handle(callId, next)
      }
    } finally {
      draining = false
    }
  }

  /** The call's details changed: a name that just came may decide a call still waiting for it. */
  fun details(id: String, details: CallDetails) {
    val call = live[id] ?: return
    if (call.details == details) return
    live[id] = call.copy(details = details)
    publish()
    if (details.nameKnown && !call.details.nameKnown) {
      ports.notes.nameArrived(id, ports.clock.elapsedMs() - call.addedAtMs)
      ports.gate.decideWithName(id, details.callerName)?.let { on(id, CallEvent.GateAnswered(it)) }
    }
  }

  /** Do Not Disturb or the ringer switch changed: each call reads what it means for it. */
  fun ringContextChanged() = live.keys.toList().forEach { id -> live[id]?.let { on(id, CallEvent.RingContextChanged(it.telecom.ringContext())) } }

  /** An event about the phone rather than one call: the silence key, Telecom taking every call away. */
  fun everyCall(event: CallEvent) = live.keys.toList().forEach { on(it, event) }

  private fun start(id: String, telecom: TelecomCall, details: CallDetails, started: Transition) {
    live[id] = LiveCall(telecom, started.session, details, ports.clock.elapsedMs())
    effects.run(id, telecom, started.effects)
    publish()
  }

  private fun handle(id: String, event: CallEvent) {
    val call = live[id] ?: return
    val otherCallTalking = live.any { (other, it) -> other != id && it.session.phase in TALKING }
    val env = CallEnvironment(ports.clock.elapsedMs(), call.telecom.ringContext(), ports.screen.visible(), primary = live.keys.first() == id, otherCallTalking)
    val next = call.session.on(event, env)
    live[id] = call.copy(session = next.session)
    effects.run(id, call.telecom, next.effects)
    publish()
  }

  private fun publish() {
    shown.value = live.map { (id, call) -> CallView(id, call.session.phase, call.details.number, call.details) }
  }
}
