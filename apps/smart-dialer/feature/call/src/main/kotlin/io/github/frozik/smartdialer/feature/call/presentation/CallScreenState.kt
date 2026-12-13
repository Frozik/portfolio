package io.github.frozik.smartdialer.feature.call.presentation

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.ImageBitmap

/** Where a call shown on the call screen is in its life. */
enum class CallStage {
  INCOMING,
  CHOOSING_SIM,
  DIALING,
  ACTIVE,
  HELD,
  ENDING,
  ENDED,
}

/** One call as the call screen draws it; [connectedAtWallMs] runs the timer. */
data class ShownCall(
  val id: String,
  val stage: CallStage,
  val name: String?,
  val number: String?,
  val face: ImageBitmap? = null,
  val connectedAtWallMs: Long? = null,
  val canHold: Boolean = false,
  val canMerge: Boolean = false,
  /** A conference: the network's call with several people on it. */
  val conference: Boolean = false,
)

/** Where the calls' sound goes. */
enum class ShownRoute {
  EARPIECE,
  SPEAKER,
  WIRED,
  BLUETOOTH,
  OTHER,
}

/** The calls' sound as the screen shows it: the microphone, where the sound goes, and where it may go. */
data class ShownSound(val muted: Boolean = false, val route: ShownRoute = ShownRoute.EARPIECE, val routes: Set<ShownRoute> = setOf(ShownRoute.EARPIECE, ShownRoute.SPEAKER)) {
  val speaker get() = route == ShownRoute.SPEAKER

  /** A headset is there to choose: the speaker button becomes a choice of where the sound goes. */
  val choosable get() = ShownRoute.WIRED in routes || ShownRoute.BLUETOOTH in routes
}

/**
 * The call screen: the call in front, the others behind it, the sound, the texts a ringing call can
 * be turned down with, and the SIMs an outgoing call waiting for one can go through.
 */
data class CallScreenState(
  val call: ShownCall?,
  val others: List<ShownCall> = emptyList(),
  val sound: ShownSound = ShownSound(),
  val replies: List<String> = emptyList(),
  val sims: List<String> = emptyList(),
)

/** Where the calls' sound goes, and the microphone: the same for every call. */
interface SoundActions {
  fun mute(on: Boolean)

  fun speaker(on: Boolean)

  fun route(to: ShownRoute)
}

/** What the user can do on the call screen; the screen draws, the feature acts. */
interface CallScreenActions : SoundActions {
  fun answer(callId: String)

  fun decline(callId: String)

  fun reply(callId: String, text: String)

  fun hangUp(callId: String)

  fun chooseSim(callId: String, index: Int)

  fun hold(callId: String, on: Boolean)

  fun merge(callId: String)

  /** Opens the keypad for another call; Telecom holds the one talked on when it is placed. */
  fun addCall()

  fun pressDigit(callId: String, digit: Char)

  fun releaseDigit(callId: String)
}

/** How a skin draws the call screen. */
interface CallScreenSkin {
  @Composable
  fun CallScreen(state: CallScreenState, actions: CallScreenActions)
}

/** The call screen in the skin and the theme in use: the app picks both from the user's settings and the phone's shell. */
interface CallScreenLook {
  @Composable
  fun Show(state: CallScreenState, actions: CallScreenActions)
}
