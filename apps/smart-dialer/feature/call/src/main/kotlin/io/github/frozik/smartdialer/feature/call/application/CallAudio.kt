package io.github.frozik.smartdialer.feature.call.application

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

enum class AudioRoute {
  EARPIECE,
  SPEAKER,
  WIRED,
  BLUETOOTH,
  OTHER,
}

/** The call's sound as Telecom reports it: the microphone, where the sound goes, and where it may go. */
data class AudioView(val muted: Boolean = false, val route: AudioRoute = AudioRoute.EARPIECE, val routes: Set<AudioRoute> = setOf(AudioRoute.EARPIECE, AudioRoute.SPEAKER))

/** Telecom's commands over the sound of every call: only the bound in-call service holds them. */
interface AudioControl {
  fun mute(on: Boolean)

  fun route(to: AudioRoute)
}

/**
 * The sound of the calls, shared by the in-call service that hears Telecom and the screen that
 * shows it. Commands go nowhere while the service is not bound: there is no call to steer then.
 */
class CallAudio {
  private val state = MutableStateFlow(AudioView())
  val view: StateFlow<AudioView> = state.asStateFlow()
  var control: AudioControl? = null

  fun changed(transform: (AudioView) -> AudioView) = state.update(transform)

  fun mute(on: Boolean) = control?.mute(on)

  fun route(to: AudioRoute) = control?.route(to)

  /** Off the speaker, the sound goes where a headset would take it: Bluetooth, then a wire, then the earpiece. */
  fun speaker(on: Boolean) {
    val routes = state.value.routes
    val target = if (on) AudioRoute.SPEAKER else listOf(AudioRoute.BLUETOOTH, AudioRoute.WIRED).firstOrNull { it in routes } ?: AudioRoute.EARPIECE
    control?.route(target)
  }
}
