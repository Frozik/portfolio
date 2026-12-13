package io.github.frozik.smartdialer.skins.pixel.dialpad

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.InputChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.frozik.smartdialer.feature.dialpad.presentation.DialpadActions
import io.github.frozik.smartdialer.feature.dialpad.presentation.DialpadSkin
import io.github.frozik.smartdialer.feature.dialpad.presentation.DialpadState
import io.github.frozik.smartdialer.skins.pixel.ContactLine
import io.github.frozik.smartdialer.skins.pixel.ContactRow
import io.github.frozik.smartdialer.skins.pixel.ListAction
import io.github.frozik.smartdialer.skins.pixel.LocalCallColors
import io.github.frozik.smartdialer.skins.pixel.R
import io.github.frozik.smartdialer.skins.pixel.formatted
import io.github.frozik.smartdialer.skins.pixel.groupShape

/** A key holds its digit and two lines of letters in 65 dp: the lines are set tight, as on Google's keys. */
private val DIGIT_LINE = 30.sp
private val LETTERS_LINE = 12.sp

private val ROWS = listOf("123", "456", "789", "*0#")
private val LATIN = mapOf('2' to "ABC", '3' to "DEF", '4' to "GHI", '5' to "JKL", '6' to "MNO", '7' to "PQRS", '8' to "TUV", '9' to "WXYZ", '0' to "+")

/** The keys a long press on calls their speed-dial number. */
private val SPEED_DIAL_KEYS = '2'..'9'

/** The keys spell contacts' names in both alphabets, so both are printed on them, whatever the phone's language. */
private val CYRILLIC = mapOf('2' to "АБВГ", '3' to "ДЕЁЖЗ", '4' to "ИЙКЛ", '5' to "МНОП", '6' to "РСТУ", '7' to "ФХЦЧ", '8' to "ШЩЪЫ", '9' to "ЬЭЮЯ")

/**
 * Google Phone's dialpad: a tonal sheet with the number large at its top, the keys as capsules
 * with their letters under the digit, the green «Call» capsule under them.
 */
object PixelDialpad : DialpadSkin {
  @Composable
  override fun Dialpad(state: DialpadState, actions: DialpadActions, modifier: Modifier) {
    Column(modifier.fillMaxSize()) {
      Matches(state, actions, Modifier.weight(1f))
      Keys(state, actions)
    }
  }
}

/** What the keys point to: the contacts, then «Create contact» for the number as dialled. */
@Composable
private fun Matches(state: DialpadState, actions: DialpadActions, modifier: Modifier) {
  LazyColumn(modifier.statusBarsPadding(), contentPadding = PaddingValues(12.dp), reverseLayout = false) {
    itemsIndexed(state.matches, key = { _, match -> "${match.contactId}-${match.number}" }) { index, match ->
      ContactRow(ContactLine(match.name, match.nameMatch, match.label, match.number, match.photo), onCall = {
        actions.callMatch(match.number)
      }, Modifier.padding(bottom = 2.dp).clip(groupShape(index, state.matches.lastIndex)))
    }
    if (state.dialed.isNotEmpty()) {
      item {
        ListAction(
          R.drawable.pixel_person_add,
          stringResource(R.string.pixel_dialpad_add_contact),
          actions::addContact,
          Modifier.padding(top = 8.dp).testTag("dialpad.add_contact"),
        )
      }
    }
  }
}

@Composable
private fun Keys(state: DialpadState, actions: DialpadActions) {
  Column(
    Modifier
      .fillMaxWidth()
      .clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
      .background(MaterialTheme.colorScheme.surfaceContainer)
      .padding(horizontal = 8.dp)
      .padding(top = 8.dp, bottom = 16.dp),
    horizontalAlignment = Alignment.CenterHorizontally,
  ) {
    if (state.emergency) EmergencyTag()
    Number(state.dialed, actions, state.pasteOffered)
    ROWS.forEach { row ->
      Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        row.forEach { key -> Key(key, LATIN[key], CYRILLIC[key], actions, Modifier.weight(1f)) }
      }
    }
    Spacer(Modifier.height(16.dp))
    CallButton(state.emergency, actions)
  }
  state.deviceIds?.let { ids -> DeviceIdsDialog(ids, actions::closeDeviceIds) }
}

/** ⋮ by the number: a pause or a wait after it, for the tones a service asks for. */
@Composable
private fun FieldMenu(actions: DialpadActions, modifier: Modifier) {
  var open by remember { mutableStateOf(false) }
  Box(modifier) {
    IconButton(onClick = { open = true }, modifier = Modifier.testTag("dialpad.more")) {
      Icon(painterResource(R.drawable.pixel_more), contentDescription = stringResource(R.string.pixel_call_more), tint = MaterialTheme.colorScheme.onSurfaceVariant)
    }
    DropdownMenu(expanded = open, onDismissRequest = { open = false }) {
      DropdownMenuItem(text = { Text(stringResource(R.string.pixel_dialpad_pause)) }, onClick = {
        open = false
        actions.pause()
      })
      DropdownMenuItem(text = { Text(stringResource(R.string.pixel_dialpad_wait)) }, onClick = {
        open = false
        actions.waitMark()
      })
    }
  }
}

/** The answer to `*#06#`: each SIM slot's IMEI, or why there is none to show. */
@Composable
private fun DeviceIdsDialog(ids: List<String>, close: () -> Unit) {
  AlertDialog(
    onDismissRequest = close,
    title = { Text("IMEI") },
    text = {
      Column(Modifier.semantics { testTagsAsResourceId = true }.testTag("dialpad.imei")) {
        if (ids.isEmpty()) Text(stringResource(R.string.pixel_dialpad_imei_closed))
        ids.forEach { Text(it, style = MaterialTheme.typography.bodyLarge) }
      }
    },
    confirmButton = { TextButton(onClick = close) { Text(stringResource(android.R.string.ok)) } },
  )
}

@Composable
private fun EmergencyTag() {
  Row(Modifier.fillMaxWidth().padding(top = 8.dp).testTag("dialpad.emergency"), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
    Icon(painterResource(R.drawable.pixel_emergency), contentDescription = null, tint = MaterialTheme.colorScheme.error, modifier = Modifier.size(20.dp))
    Spacer(Modifier.width(8.dp))
    Text(stringResource(R.string.pixel_dialpad_emergency), style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.error)
  }
}

@Composable
private fun Number(dialed: String, actions: DialpadActions, pasteOffered: Boolean) {
  Box(Modifier.fillMaxWidth().height(88.dp), contentAlignment = Alignment.Center) {
    if (pasteOffered) {
      InputChip(
        selected = false,
        onClick = actions::paste,
        label = { Text(stringResource(R.string.pixel_dialpad_paste)) },
        trailingIcon = {
          Icon(
            painterResource(R.drawable.pixel_close),
            contentDescription = stringResource(R.string.pixel_promo_hide),
            modifier = Modifier.size(18.dp).clickable(onClick = actions::dismissPaste),
          )
        },
        modifier = Modifier.testTag("dialpad.paste"),
      )
    }
    Text(
      groupedWhileTyped(dialed),
      style = MaterialTheme.typography.displayMedium,
      color = MaterialTheme.colorScheme.onSurface,
      textAlign = TextAlign.Center,
      maxLines = 1,
      overflow = TextOverflow.StartEllipsis,
      modifier = Modifier.padding(horizontal = 64.dp).testTag("dialpad.number"),
    )
    if (dialed.isNotEmpty()) FieldMenu(actions, Modifier.align(Alignment.CenterStart))
    if (dialed.isNotEmpty()) {
      Box(
        Modifier
          .align(Alignment.CenterEnd)
          .size(56.dp)
          .clip(CircleShape)
          .combinedClickable(onLongClick = actions::clear, onClick = actions::backspace)
          .testTag("dialpad.backspace"),
        contentAlignment = Alignment.Center,
      ) {
        Icon(painterResource(R.drawable.pixel_backspace), contentDescription = stringResource(R.string.pixel_dialpad_backspace), tint = MaterialTheme.colorScheme.onSurfaceVariant)
      }
    }
  }
}

@Composable
private fun Key(key: Char, latin: String?, second: String?, actions: DialpadActions, modifier: Modifier) {
  val haptics = LocalHapticFeedback.current
  Column(
    modifier
      .height(65.dp)
      .clip(CircleShape)
      .background(MaterialTheme.colorScheme.surfaceContainerLowest)
      .testTag("dialpad.key.$key")
      .pointerInput(key) {
        detectTapGestures(
          onPress = {
            haptics.performHapticFeedback(HapticFeedbackType.KeyboardTap)
            actions.press(key)
            tryAwaitRelease()
            actions.release()
          },
          onLongPress = {
            when (key) {
              '0' -> actions.plus()
              in SPEED_DIAL_KEYS -> actions.speedDial(key)
            }
          },
        )
      },
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.Center,
  ) {
    val letters = MaterialTheme.typography.labelSmall.copy(lineHeight = LETTERS_LINE)
    Text(key.toString(), style = MaterialTheme.typography.headlineMedium.copy(lineHeight = DIGIT_LINE), color = MaterialTheme.colorScheme.onSurface)
    latin?.let { Text(it, style = letters, color = MaterialTheme.colorScheme.onSurfaceVariant) }
    second?.let { Text(it, style = letters, color = MaterialTheme.colorScheme.onSurfaceVariant) }
  }
}

@Composable
private fun CallButton(emergency: Boolean, actions: DialpadActions) {
  val colors = LocalCallColors.current
  val told = stringResource(R.string.pixel_dialpad_call_emergency)
  Row(
    Modifier
      .height(56.dp)
      .clip(CircleShape)
      .background(if (emergency) colors.end else colors.take)
      .combinedClickable(onClick = actions::call)
      .semantics(mergeDescendants = true) { if (emergency) contentDescription = told }
      .testTag("dialpad.call")
      .padding(horizontal = 28.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Icon(painterResource(R.drawable.pixel_call), contentDescription = null, tint = colors.onAction)
    Spacer(Modifier.width(12.dp))
    Text(stringResource(R.string.pixel_dialpad_call), style = MaterialTheme.typography.titleMedium, color = colors.onAction)
  }
}

/** The number grouped as the phone's country writes it while it is typed; what cannot be grouped stays as typed. */
private fun groupedWhileTyped(dialed: String): String = if (dialed.length < 2 || dialed.any { it == ',' || it == ';' }) dialed else formatted(dialed)
