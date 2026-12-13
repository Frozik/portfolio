package io.github.frozik.smartdialer.feature.call.presentation

import android.content.Intent
import android.os.Bundle
import android.os.PowerManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import io.github.frozik.smartdialer.feature.call.application.ANSWER_CALL_ID
import io.github.frozik.smartdialer.feature.call.application.AudioRoute
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

private const val PROXIMITY_TAG = "sd:proximity"

/**
 * The call screen: over the lock screen and waking it, the target of a ringing call's full-screen
 * intent and of the call notification. It leaves once no call is left to show.
 */
class InCallActivity : ComponentActivity() {
  private lateinit var model: CallScreenModel
  private var proximity: PowerManager.WakeLock? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    setShowWhenLocked(true)
    setTurnScreenOn(true)
    val host = application as CallScreenHost
    model = CallScreenModel(host, lifecycleScope)
    answerFrom(intent)
    lifecycleScope.launch {
      model.state.collect { state ->
        if (state.call == null && host.callSessions.calls.value.isEmpty()) finish()
        holdProximity(state, host.callAudio.view.value.route)
      }
    }
    setContent {
      val look by produceState<CallScreenLook?>(null) { value = withContext(Dispatchers.IO) { host.callScreenLook() } }
      val state by model.state.collectAsStateWithLifecycle()
      Box(Modifier.semantics { testTagsAsResourceId = true }) { look?.Show(state, model) }
    }
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    answerFrom(intent)
  }

  override fun onStart() {
    super.onStart()
    CallScreenVisibility.shown = true
  }

  override fun onStop() {
    CallScreenVisibility.shown = false
    super.onStop()
  }

  override fun onDestroy() {
    proximity?.takeIf { it.isHeld }?.release()
    super.onDestroy()
  }

  /** «Answer» on the notification opens this screen with the call's id: the screen answers it as it opens. */
  private fun answerFrom(intent: Intent) {
    intent.getStringExtra(ANSWER_CALL_ID)?.let(model::answer)
    intent.removeExtra(ANSWER_CALL_ID)
  }

  /** At the ear the screen goes dark, so a cheek neither hangs up nor mutes. */
  private fun holdProximity(state: CallScreenState, route: AudioRoute) {
    val atEar = state.call?.stage in setOf(CallStage.ACTIVE, CallStage.DIALING) && route == AudioRoute.EARPIECE
    val lock = proximity ?: getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK, PROXIMITY_TAG).also { proximity = it }
    if (atEar && !lock.isHeld) lock.acquire()
    if (!atEar && lock.isHeld) lock.release(PowerManager.RELEASE_FLAG_WAIT_FOR_NO_PROXIMITY)
  }
}
