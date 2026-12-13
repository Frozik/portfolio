package io.github.frozik.smartdialer.skins.pixel.call

import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenActions
import io.github.frozik.smartdialer.feature.call.presentation.ShownCall
import io.github.frozik.smartdialer.skins.pixel.LocalCallColors
import io.github.frozik.smartdialer.skins.pixel.R
import kotlinx.coroutines.launch
import kotlin.math.abs
import kotlin.math.roundToInt

/** Past this share of its way to either end the handle acts; short of it, it springs back. */
private const val COMMIT_SHARE = 0.6f

/** A ringing call: «Message» over the swipe handle — left turns the call down, right takes it. */
@Composable
internal fun Incoming(call: ShownCall, replies: List<String>, actions: CallScreenActions) {
  var replying by rememberSaveable { mutableStateOf(false) }
  Column(Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = 32.dp).padding(bottom = 48.dp), horizontalAlignment = Alignment.CenterHorizontally) {
    if (replies.isNotEmpty()) {
      Row(
        Modifier
          .clip(CircleShape)
          .background(MaterialTheme.colorScheme.surfaceContainerHigh)
          .clickable { replying = true }
          .testTag("call.message")
          .padding(horizontal = 20.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Icon(painterResource(R.drawable.pixel_message), contentDescription = null, modifier = Modifier.size(20.dp), tint = MaterialTheme.colorScheme.primary)
        Spacer(Modifier.width(10.dp))
        Text(stringResource(R.string.pixel_call_message), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurface)
      }
      Spacer(Modifier.height(40.dp))
    }
    AnswerHandle(onAnswer = { actions.answer(call.id) }, onDecline = { actions.decline(call.id) })
  }
  if (replying) {
    Replies(
      replies,
      onPick = { text ->
        replying = false
        actions.reply(call.id, text)
      },
      onClose = { replying = false },
    )
  }
}

@Composable
private fun AnswerHandle(onAnswer: () -> Unit, onDecline: () -> Unit) {
  val answer = stringResource(R.string.pixel_call_answer)
  val decline = stringResource(R.string.pixel_call_decline)
  val offset = remember { Animatable(0f) }
  val scope = rememberCoroutineScope()
  BoxWithConstraints(
    Modifier
      .fillMaxWidth()
      .height(96.dp)
      .clip(CircleShape)
      .background(MaterialTheme.colorScheme.surfaceContainerHigh)
      .testTag("call.handle")
      .semantics {
        customActions = listOf(CustomAccessibilityAction(answer) { onAnswer().let { true } }, CustomAccessibilityAction(decline) { onDecline().let { true } })
      },
    contentAlignment = Alignment.Center,
  ) {
    val thumb = 96.dp
    val travel = with(LocalDensity.current) { (maxWidth - thumb).toPx() / 2 }
    Row(Modifier.fillMaxWidth().padding(horizontal = 28.dp), horizontalArrangement = Arrangement.SpaceBetween) {
      Text(decline, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurface)
      Text(answer, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurface)
    }
    Box(
      Modifier
        .offset { IntOffset(offset.value.roundToInt(), 0) }
        .size(width = thumb, height = 72.dp)
        .clip(CircleShape)
        .background(if (offset.value < 0) LocalCallColors.current.end else Color.White)
        .pointerInput(travel) {
          detectHorizontalDragGestures(
            onDragEnd = {
              scope.launch {
                val share = offset.value / travel
                when {
                  share >= COMMIT_SHARE -> onAnswer()
                  share <= -COMMIT_SHARE -> onDecline()
                }
                if (abs(share) < COMMIT_SHARE) offset.animateTo(0f) else offset.snapTo(offset.value.coerceIn(-travel, travel))
              }
            },
            onDragCancel = { scope.launch { offset.animateTo(0f) } },
          ) { _, dragged -> scope.launch { offset.snapTo((offset.value + dragged).coerceIn(-travel, travel)) } }
        },
      contentAlignment = Alignment.Center,
    ) {
      Icon(
        painterResource(if (offset.value < 0) R.drawable.pixel_call_end else R.drawable.pixel_call),
        contentDescription = null,
        tint = if (offset.value < 0) Color.White else LocalCallColors.current.take,
        modifier = Modifier.size(32.dp),
      )
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Replies(replies: List<String>, onPick: (String) -> Unit, onClose: () -> Unit) {
  ModalBottomSheet(onDismissRequest = onClose) {
    Text(
      stringResource(R.string.pixel_call_replies),
      style = MaterialTheme.typography.titleLarge,
      modifier = Modifier.padding(horizontal = 24.dp, vertical = 12.dp),
    )
    replies.forEachIndexed { index, reply ->
      if (index > 0) HorizontalDivider(Modifier.padding(horizontal = 24.dp), color = MaterialTheme.colorScheme.surfaceContainerHighest)
      Text(
        reply,
        style = MaterialTheme.typography.bodyLarge,
        modifier = Modifier.fillMaxWidth().clickable { onPick(reply) }.padding(horizontal = 24.dp, vertical = 18.dp),
      )
    }
    Spacer(Modifier.height(24.dp))
  }
}
