package io.github.frozik.smartdialer.feature.call.presentation

import android.graphics.BitmapFactory
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import io.github.frozik.smartdialer.feature.call.application.AudioRoute
import io.github.frozik.smartdialer.feature.call.application.CallAudio
import io.github.frozik.smartdialer.feature.call.application.CallScreenPresence
import io.github.frozik.smartdialer.feature.call.application.CallSessions
import io.github.frozik.smartdialer.feature.call.application.CallerFaces
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** What the process's call sessions ask of the app: the sessions, their sound, the callers' photos and the look of the screen. */
interface CallScreenHost {
  val callSessions: CallSessions
  val callAudio: CallAudio
  val callerFaces: CallerFaces

  /** Reads the user's settings: call it off the main thread. */
  suspend fun callScreenLook(): CallScreenLook

  /** Opens the dialer's keypad over the call, for another one. */
  fun addCall()
}

/** Whether the call screen is on the display; the screen itself keeps it current. */
object CallScreenVisibility : CallScreenPresence {
  @Volatile
  var shown = false

  override fun visible() = shown
}

/** The call screen's state over the live calls, and the user's commands back to Telecom; lives as long as the screen. */
class CallScreenModel(private val host: CallScreenHost, private val scope: CoroutineScope) : CallScreenActions {
  private val sessions = host.callSessions
  private val faces = MutableStateFlow<Map<String, ImageBitmap>>(emptyMap())
  private val asked = mutableSetOf<String>()

  val state: StateFlow<CallScreenState> =
    combine(sessions.calls, host.callAudio.view, faces) { calls, audio, known ->
      calls.mapNotNull { it.number }.filter(asked::add).forEach(::loadFace)
      val ringing = calls.firstOrNull { stageOf(it.phase) == CallStage.INCOMING }?.let { sessions.telecomOf(it.id) }
      val choosing = calls.firstOrNull { stageOf(it.phase) == CallStage.CHOOSING_SIM }?.let { sessions.telecomOf(it.id) }
      callScreenOf(calls, audio, known, FrontChoices(ringing?.replies().orEmpty(), choosing?.simChoices().orEmpty()))
    }.stateIn(scope, SharingStarted.Eagerly, CallScreenState(call = null))

  private fun loadFace(number: String) {
    scope.launch {
      val face = withContext(Dispatchers.IO) { host.callerFaces.faceOf(number)?.let { BitmapFactory.decodeByteArray(it, 0, it.size)?.asImageBitmap() } }
      if (face != null) faces.update { it + (number to face) }
    }
  }

  override fun answer(callId: String) {
    sessions.telecomOf(callId)?.answer()
  }

  override fun decline(callId: String) {
    sessions.telecomOf(callId)?.decline()
  }

  override fun reply(callId: String, text: String) {
    sessions.telecomOf(callId)?.reject(text)
  }

  override fun hangUp(callId: String) {
    sessions.telecomOf(callId)?.disconnect()
  }

  override fun chooseSim(callId: String, index: Int) {
    sessions.telecomOf(callId)?.chooseSim(index)
  }

  override fun hold(callId: String, on: Boolean) {
    sessions.telecomOf(callId)?.let { if (on) it.hold() else it.unhold() }
  }

  override fun mute(on: Boolean) {
    host.callAudio.mute(on)
  }

  override fun speaker(on: Boolean) = host.callAudio.speaker(on)

  override fun route(to: ShownRoute) {
    host.callAudio.route(AudioRoute.valueOf(to.name))
  }

  override fun merge(callId: String) {
    sessions.telecomOf(callId)?.merge()
  }

  override fun addCall() = host.addCall()

  override fun pressDigit(callId: String, digit: Char) {
    sessions.telecomOf(callId)?.playDtmf(digit)
  }

  override fun releaseDigit(callId: String) {
    sessions.telecomOf(callId)?.stopDtmf()
  }
}
