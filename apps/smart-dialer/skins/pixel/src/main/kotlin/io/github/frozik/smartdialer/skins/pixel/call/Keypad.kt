package io.github.frozik.smartdialer.skins.pixel.call

import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp

private val KEYS = listOf(listOf('1', '2', '3'), listOf('4', '5', '6'), listOf('7', '8', '9'), listOf('*', '0', '#'))
private val LETTERS = mapOf('2' to "ABC", '3' to "DEF", '4' to "GHI", '5' to "JKL", '6' to "MNO", '7' to "PQRS", '8' to "TUV", '9' to "WXYZ", '0' to "+")

/** The tones keypad over the tray: what was pressed in a line, the tone sounding for as long as a key is held. */
@Composable
internal fun Keypad(onKey: (Char) -> Unit, onRelease: () -> Unit, onClose: () -> Unit) {
  var typed by rememberSaveable { mutableStateOf("") }
  Column(Modifier.fillMaxWidth().padding(bottom = 16.dp)) {
    SheetHeader(typed, onClose)
    KEYS.forEach { row ->
      Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        row.forEach { key ->
          Column(
            Modifier
              .weight(1f)
              .height(65.dp)
              .clip(CircleShape)
              .background(MaterialTheme.colorScheme.surfaceContainerLowest)
              .testTag("call.key.$key")
              .pointerInput(key) {
                detectTapGestures(
                  onPress = {
                    typed += key
                    onKey(key)
                    tryAwaitRelease()
                    onRelease()
                  },
                )
              },
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
          ) {
            Text(key.toString(), style = MaterialTheme.typography.headlineMedium, textAlign = TextAlign.Center)
            LETTERS[key]?.let { Text(it, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
          }
        }
      }
    }
    Box(Modifier.height(8.dp))
  }
}
