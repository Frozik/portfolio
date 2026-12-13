package io.github.frozik.smartdialer.app.calls

import io.github.frozik.smartdialer.feature.call.application.CallGate
import io.github.frozik.smartdialer.feature.call.domain.BypassReason
import io.github.frozik.smartdialer.feature.call.domain.CallOutcome
import io.github.frozik.smartdialer.feature.call.domain.DelayReason
import io.github.frozik.smartdialer.feature.call.domain.EndCause
import io.github.frozik.smartdialer.feature.call.domain.GateAnswer
import io.github.frozik.smartdialer.feature.call.domain.IncomingFacts
import io.github.frozik.smartdialer.feature.call.domain.Verdict
import io.github.frozik.smartdialer.feature.screening.application.NameGate
import io.github.frozik.smartdialer.feature.screening.domain.LedgerBypass
import io.github.frozik.smartdialer.feature.screening.domain.LedgerEnd
import io.github.frozik.smartdialer.feature.screening.domain.ScreenedCall
import io.github.frozik.smartdialer.feature.screening.domain.Screening
import io.github.frozik.smartdialer.feature.screening.domain.ScreeningOutcome

/** The call path's gate, answered by the screening feature: the two features know nothing of each other. */
class ScreeningCallGate(private val gate: NameGate) : CallGate {
  override suspend fun decide(callId: String, call: IncomingFacts, secondCall: Boolean): GateAnswer = answerOf(gate.decide(callId, screenedOf(call, secondCall)))

  override fun bypassed(callId: String, call: IncomingFacts, reason: BypassReason) = gate.bypassed(callId, screenedOf(call, secondCall = false), LedgerBypass.valueOf(reason.name))

  private fun screenedOf(call: IncomingFacts, secondCall: Boolean) = ScreenedCall(
    number = call.number,
    nameKnown = call.nameKnown,
    callerName = call.callerName,
    nameHidden = call.nameHidden,
    hfpConnected = call.hfpConnected,
    wiredHeadset = call.wiredHeadset,
    carMode = call.carMode,
    emergencyCallbackMode = call.emergencyCallbackMode,
    secondCall = secondCall,
    createdWallMs = call.createdWallMs,
  )

  override fun decideWithoutName(callId: String): GateAnswer = answerOf(gate.decideWithoutName(callId))

  override fun decideWithName(callId: String, callerName: String?): GateAnswer = answerOf(gate.decideWithName(callId, callerName))

  override fun release(callId: String, outcome: CallOutcome) = gate.release(
    callId,
    ScreeningOutcome(outcome.ringMs, outcome.hfpRang, outcome.answeredWhileDelayed, endOf(outcome.cause), outcome.handedOff),
  )

  private fun endOf(cause: EndCause): LedgerEnd = when (cause) {
    EndCause.LOCAL -> LedgerEnd.LOCAL
    EndCause.REMOTE -> LedgerEnd.REMOTE
    EndCause.ERROR -> LedgerEnd.ERROR
    EndCause.MISSED -> LedgerEnd.MISSED
    EndCause.REJECTED -> LedgerEnd.REJECTED
    EndCause.CANCELED -> LedgerEnd.CANCELED
    EndCause.BUSY -> LedgerEnd.BUSY
    EndCause.ANSWERED_ELSEWHERE -> LedgerEnd.ANSWERED_ELSEWHERE
    EndCause.OTHER -> LedgerEnd.OTHER
  }

  private fun answerOf(screening: Screening): GateAnswer = when (screening) {
    Screening.Ring -> GateAnswer.Final(Verdict.Pass)
    Screening.Silence -> GateAnswer.Final(Verdict.Silence)
    Screening.Reject -> GateAnswer.Final(Verdict.Reject(null))
    is Screening.WaitForName -> GateAnswer.AwaitName(screening.deadlineElapsedMs, if (screening.debug) DelayReason.DEBUG_HOLD else DelayReason.NAME)
  }
}
