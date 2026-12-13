package io.github.frozik.smartdialer.skins.pixel.call

import androidx.activity.compose.BackHandler
import androidx.annotation.DrawableRes
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenActions
import io.github.frozik.smartdialer.feature.call.presentation.CallStage
import io.github.frozik.smartdialer.feature.call.presentation.ShownCall
import io.github.frozik.smartdialer.feature.call.presentation.ShownRoute
import io.github.frozik.smartdialer.feature.call.presentation.ShownSound
import io.github.frozik.smartdialer.skins.pixel.LocalCallColors
import io.github.frozik.smartdialer.skins.pixel.R

private const val GONE_ALPHA = 0.38f

private enum class Panel {
  NONE,
  KEYPAD,
  MORE,
  AUDIO,
}

/** A button of the tray: its icon when off and when on, its label, its test tag. */
private enum class TrayItem(@DrawableRes val off: Int, @DrawableRes val on: Int, val label: Int, val tag: String) {
  KEYPAD(R.drawable.pixel_dialpad, R.drawable.pixel_dialpad, R.string.pixel_call_keypad, "call.keypad"),
  MUTE(R.drawable.pixel_mic, R.drawable.pixel_mic_off, R.string.pixel_call_mute, "call.mute"),
  SPEAKER(R.drawable.pixel_speaker, R.drawable.pixel_speaker, R.string.pixel_call_speaker, "call.speaker"),
  AUDIO(R.drawable.pixel_bluetooth, R.drawable.pixel_bluetooth, R.string.pixel_call_audio, "call.audio"),
  MORE(R.drawable.pixel_more, R.drawable.pixel_more, R.string.pixel_call_more, "call.more"),
}

/** A call being dialled, talked on, held or just ended: a tonal tray of four buttons over the red capsule. */
@Composable
internal fun Talking(call: ShownCall, audio: ShownSound, actions: CallScreenActions) {
  var panel by rememberSaveable { mutableStateOf(Panel.NONE) }
  val live = call.stage != CallStage.ENDED && call.stage != CallStage.ENDING
  BackHandler(enabled = panel != Panel.NONE) { panel = Panel.NONE }
  Column(
    Modifier
      .fillMaxWidth()
      .clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
      .background(MaterialTheme.colorScheme.surfaceContainer)
      .alpha(if (live) 1f else GONE_ALPHA)
      .navigationBarsPadding()
      .padding(horizontal = 16.dp)
      .padding(top = 16.dp, bottom = 24.dp),
    horizontalAlignment = Alignment.CenterHorizontally,
  ) {
    when (panel) {
      Panel.KEYPAD -> Keypad(onKey = { actions.pressDigit(call.id, it) }, onRelease = { actions.releaseDigit(call.id) }, onClose = { panel = Panel.NONE })
      Panel.MORE -> More(call, actions, onClose = { panel = Panel.NONE })
      Panel.AUDIO -> Routes(audio, actions, onClose = { panel = Panel.NONE })
      Panel.NONE -> Unit
    }
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
      TrayButton(TrayItem.KEYPAD, on = panel == Panel.KEYPAD, enabled = live) { panel = if (panel == Panel.KEYPAD) Panel.NONE else Panel.KEYPAD }
      TrayButton(TrayItem.MUTE, on = audio.muted, enabled = live) { actions.mute(!audio.muted) }
      if (audio.choosable) {
        TrayButton(TrayItem.AUDIO, on = panel == Panel.AUDIO, enabled = live) { panel = if (panel == Panel.AUDIO) Panel.NONE else Panel.AUDIO }
      } else {
        TrayButton(TrayItem.SPEAKER, on = audio.speaker, enabled = live) { actions.speaker(!audio.speaker) }
      }
      TrayButton(TrayItem.MORE, on = panel == Panel.MORE, enabled = live) { panel = if (panel == Panel.MORE) Panel.NONE else Panel.MORE }
    }
    Spacer(Modifier.height(24.dp))
    val hangUp = stringResource(R.string.pixel_call_hang_up)
    Box(
      Modifier
        .size(width = 178.dp, height = 72.dp)
        .clip(CircleShape)
        .background(LocalCallColors.current.end)
        .clickable(enabled = live) { actions.hangUp(call.id) }
        .testTag("call.end")
        .semantics {
          contentDescription = hangUp
          role = Role.Button
        },
      contentAlignment = Alignment.Center,
    ) {
      Icon(painterResource(R.drawable.pixel_call_end), contentDescription = null, tint = LocalCallColors.current.onAction, modifier = Modifier.size(32.dp))
    }
  }
}

@Composable
private fun TrayButton(item: TrayItem, on: Boolean, enabled: Boolean, onClick: () -> Unit) {
  val colors = MaterialTheme.colorScheme
  Column(horizontalAlignment = Alignment.CenterHorizontally) {
    Box(
      Modifier
        .size(width = 80.dp, height = 68.dp)
        .clip(RoundedCornerShape(28.dp))
        .background(if (on) colors.primaryContainer else colors.surfaceContainerLowest)
        .clickable(enabled = enabled, onClick = onClick)
        .testTag(item.tag)
        .semantics {
          role = Role.Switch
          selected = on
        },
      contentAlignment = Alignment.Center,
    ) {
      Icon(
        painterResource(if (on) item.on else item.off),
        contentDescription = null,
        tint = if (on) colors.onPrimaryContainer else colors.onSurface,
        modifier = Modifier.size(28.dp),
      )
    }
    Spacer(Modifier.height(8.dp))
    Text(stringResource(item.label), style = MaterialTheme.typography.labelLarge, color = colors.onSurfaceVariant)
  }
}

/** The sheet over the tray: «More» with a header and its ✕, the actions as tonal plates. */
@Composable
private fun More(call: ShownCall, actions: CallScreenActions, onClose: () -> Unit) {
  val held = call.stage == CallStage.HELD
  Column(Modifier.fillMaxWidth().padding(bottom = 16.dp)) {
    SheetHeader(stringResource(R.string.pixel_call_more), onClose)
    SheetAction(R.drawable.pixel_add_call, R.string.pixel_call_add, "call.add") {
      onClose()
      actions.addCall()
    }
    if (call.canMerge) {
      SheetAction(R.drawable.pixel_merge, R.string.pixel_call_merge, "call.merge") {
        onClose()
        actions.merge(call.id)
      }
    }
    if (call.canHold) {
      SheetAction(if (held) R.drawable.pixel_resume else R.drawable.pixel_pause, if (held) R.string.pixel_call_resume else R.string.pixel_call_hold, "call.hold") {
        onClose()
        actions.hold(call.id, on = !held)
      }
    }
  }
}

/** Where the sound may go, the one it goes to stressed: the phone, the speaker, a wired or a Bluetooth headset. */
@Composable
private fun Routes(audio: ShownSound, actions: CallScreenActions, onClose: () -> Unit) {
  Column(Modifier.fillMaxWidth().padding(bottom = 16.dp)) {
    SheetHeader(stringResource(R.string.pixel_call_audio), onClose)
    ShownRoute.entries.filter { it in audio.routes }.forEach { route ->
      SheetAction(iconOf(route), nameOf(route), "call.route.${route.name.lowercase()}", chosen = route == audio.route) {
        onClose()
        actions.route(route)
      }
    }
  }
}

private fun iconOf(route: ShownRoute) = when (route) {
  ShownRoute.EARPIECE -> R.drawable.pixel_call
  ShownRoute.SPEAKER -> R.drawable.pixel_speaker
  ShownRoute.WIRED -> R.drawable.pixel_headset
  ShownRoute.BLUETOOTH -> R.drawable.pixel_bluetooth
  ShownRoute.OTHER -> R.drawable.pixel_headset
}

private fun nameOf(route: ShownRoute) = when (route) {
  ShownRoute.EARPIECE -> R.string.pixel_route_earpiece
  ShownRoute.SPEAKER -> R.string.pixel_route_speaker
  ShownRoute.WIRED -> R.string.pixel_route_wired
  ShownRoute.BLUETOOTH -> R.string.pixel_route_bluetooth
  ShownRoute.OTHER -> R.string.pixel_route_other
}

@Composable
private fun SheetAction(@DrawableRes icon: Int, label: Int, tag: String, chosen: Boolean = false, onClick: () -> Unit) {
  val colors = MaterialTheme.colorScheme
  Row(
    Modifier
      .fillMaxWidth()
      .padding(vertical = 1.dp)
      .clip(RoundedCornerShape(24.dp))
      .background(if (chosen) colors.primaryContainer else colors.surfaceContainerLowest)
      .clickable(onClick = onClick)
      .testTag(tag)
      .padding(horizontal = 20.dp, vertical = 18.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Icon(painterResource(icon), contentDescription = null, tint = if (chosen) colors.onPrimaryContainer else colors.onSurface)
    Spacer(Modifier.size(20.dp))
    Text(stringResource(label), style = MaterialTheme.typography.titleMedium, color = if (chosen) colors.onPrimaryContainer else colors.onSurface)
  }
}

@Composable
internal fun SheetHeader(title: String?, onClose: () -> Unit) {
  Row(Modifier.fillMaxWidth().padding(start = 8.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
    Text(title.orEmpty(), style = MaterialTheme.typography.headlineSmall, modifier = Modifier.weight(1f))
    IconButton(onClick = onClose) { Icon(painterResource(R.drawable.pixel_close), contentDescription = stringResource(R.string.pixel_call_close)) }
  }
}
