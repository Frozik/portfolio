package io.github.frozik.smartdialer.feature.call.presentation

import androidx.compose.ui.graphics.ImageBitmap
import io.github.frozik.smartdialer.feature.call.application.AudioView
import io.github.frozik.smartdialer.feature.call.application.CallView
import io.github.frozik.smartdialer.feature.call.application.Conference
import io.github.frozik.smartdialer.feature.call.domain.SessionPhase

/** The call that takes the screen: one ringing first, then the one talked on, then the rest. */
private val FRONT_ORDER = listOf(CallStage.INCOMING, CallStage.CHOOSING_SIM, CallStage.ACTIVE, CallStage.DIALING, CallStage.ENDING, CallStage.HELD, CallStage.ENDED)

/** A call the filter still checks, one being turned away, and one gone are not the screen's to show; nor a conference's own calls. */
fun stageOf(phase: SessionPhase): CallStage? = when (phase) {
  is SessionPhase.Ringing, is SessionPhase.Silent -> CallStage.INCOMING
  is SessionPhase.AwaitingSim -> CallStage.CHOOSING_SIM
  SessionPhase.Dialing -> CallStage.DIALING
  SessionPhase.Active -> CallStage.ACTIVE
  SessionPhase.Held -> CallStage.HELD
  SessionPhase.Disconnecting -> CallStage.ENDING
  is SessionPhase.Disconnected -> CallStage.ENDED
  SessionPhase.Deciding, is SessionPhase.Delayed, is SessionPhase.Rejecting, SessionPhase.Ended -> null
}

/** What Telecom offers the call in front: the replies of a ringing one, the SIMs of one waiting for a SIM. */
data class FrontChoices(val replies: List<String> = emptyList(), val sims: List<String> = emptyList())

/** The call screen of these calls: [faces] by number, [choices] for the call in front. */
fun callScreenOf(calls: List<CallView>, audio: AudioView, faces: Map<String, ImageBitmap>, choices: FrontChoices): CallScreenState {
  val shown =
    calls.mapNotNull { call ->
      val stage = stageOf(call.phase) ?: return@mapNotNull null
      if (call.details.conference == Conference.MEMBER) return@mapNotNull null
      ShownCall(
        id = call.id,
        stage = stage,
        name = call.details.name,
        number = call.number,
        face = call.number?.let(faces::get),
        connectedAtWallMs = call.details.connectedAtWallMs,
        canHold = call.details.canHold,
        canMerge = call.details.canMerge,
        conference = call.details.conference == Conference.HOST,
      )
    }
  val front = shown.minByOrNull { FRONT_ORDER.indexOf(it.stage) }
  return CallScreenState(
    call = front,
    others = shown - setOfNotNull(front),
    sound = ShownSound(audio.muted, ShownRoute.valueOf(audio.route.name), audio.routes.map { ShownRoute.valueOf(it.name) }.toSet()),
    replies = choices.replies.takeIf { front?.stage == CallStage.INCOMING }.orEmpty(),
    sims = choices.sims.takeIf { front?.stage == CallStage.CHOOSING_SIM }.orEmpty(),
  )
}
