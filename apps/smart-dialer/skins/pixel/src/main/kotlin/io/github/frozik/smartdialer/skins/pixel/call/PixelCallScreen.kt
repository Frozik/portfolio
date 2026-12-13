package io.github.frozik.smartdialer.skins.pixel.call

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenActions
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenSkin
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenState
import io.github.frozik.smartdialer.feature.call.presentation.CallStage
import io.github.frozik.smartdialer.feature.call.presentation.ShownCall
import io.github.frozik.smartdialer.skins.pixel.R
import io.github.frozik.smartdialer.skins.pixel.formatted
import kotlinx.coroutines.delay
import java.util.Locale

private const val TICK_MS = 1_000L
private const val SECONDS_IN_MINUTE = 60
private const val SECONDS_IN_HOUR = 3_600

/**
 * Google Phone's call screen: the status or the timer small at the top, the name large under it,
 * the number with its kind, the face in the middle; every action at the bottom, in reach of the thumb.
 */
object PixelCallScreen : CallScreenSkin {
  @Composable
  override fun CallScreen(state: CallScreenState, actions: CallScreenActions) {
    val call = state.call ?: return
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.surface) {
      Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
          Spacer(Modifier.height(44.dp))
          Status(call)
          Spacer(Modifier.height(16.dp))
          Text(
            if (call.conference) stringResource(R.string.pixel_call_conference) else call.name ?: call.number?.let(::formatted) ?: stringResource(R.string.pixel_call_unknown),
            style = MaterialTheme.typography.displayMedium,
            color = MaterialTheme.colorScheme.onSurface,
            textAlign = TextAlign.Center,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
          )
          if (call.name != null && call.number != null) {
            Spacer(Modifier.height(8.dp))
            Text(formatted(call.number.orEmpty()), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
          }
          state.others.firstOrNull()?.let { other ->
            Spacer(Modifier.height(16.dp))
            OtherCall(other, actions)
          }
          Spacer(Modifier.height(48.dp))
          CallFace(call)
        }
        Box(Modifier.align(Alignment.BottomCenter)) {
          when (call.stage) {
            CallStage.INCOMING -> Incoming(call, state.replies, actions)
            CallStage.CHOOSING_SIM -> SimChoice(call, state.sims, actions)
            else -> Talking(call, state.sound, actions)
          }
        }
      }
    }
  }
}

@Composable
private fun Status(call: ShownCall) {
  val text =
    when (call.stage) {
      CallStage.INCOMING -> stringResource(R.string.pixel_call_incoming)
      CallStage.DIALING, CallStage.CHOOSING_SIM -> stringResource(R.string.pixel_call_dialing)
      CallStage.HELD -> stringResource(R.string.pixel_call_held)
      CallStage.ENDING -> stringResource(R.string.pixel_call_ending)
      CallStage.ENDED -> stringResource(R.string.pixel_call_ended)
      CallStage.ACTIVE -> call.connectedAtWallMs?.let { elapsed(it) }.orEmpty()
    }
  Text(text, style = MaterialTheme.typography.titleLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
}

@Composable
private fun elapsed(sinceWallMs: Long): String {
  var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
  LaunchedEffect(sinceWallMs) {
    while (true) {
      now = System.currentTimeMillis()
      delay(TICK_MS - now % TICK_MS)
    }
  }
  val seconds = ((now - sinceWallMs) / TICK_MS).coerceAtLeast(0).toInt()
  val clock = "%02d:%02d".format(Locale.ROOT, seconds % SECONDS_IN_HOUR / SECONDS_IN_MINUTE, seconds % SECONDS_IN_MINUTE)
  return if (seconds >= SECONDS_IN_HOUR) "${seconds / SECONDS_IN_HOUR}:$clock" else clock
}
