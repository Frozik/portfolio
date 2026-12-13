package io.github.frozik.smartdialer.skins.pixel.contacts

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectable
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.contacts.presentation.NumberQuestion
import io.github.frozik.smartdialer.feature.contacts.presentation.NumberView
import io.github.frozik.smartdialer.skins.pixel.R
import io.github.frozik.smartdialer.skins.pixel.formatted

/** «Which number?» as Google Contacts asks it: the numbers as radio buttons, then «Just once» or «Always». */
@Composable
internal fun NumberQuestionDialog(question: NumberQuestion, onAnswer: (NumberView, Boolean) -> Unit, onDismiss: () -> Unit) {
  var chosen by rememberSaveable(question) { mutableStateOf<Long?>(null) }
  val number = question.numbers.firstOrNull { it.dataId == chosen }
  AlertDialog(
    onDismissRequest = onDismiss,
    modifier = Modifier.testTag("number-choice"),
    title = { Text(stringResource(if (question.forMessage) R.string.pixel_number_choice_message else R.string.pixel_number_choice_call)) },
    text = {
      Column(Modifier.semantics { testTagsAsResourceId = true }) {
        question.numbers.forEach { option ->
          Row(
            Modifier.fillMaxWidth().selectable(selected = chosen == option.dataId, onClick = { chosen = option.dataId }).padding(vertical = 8.dp).testTag("number-choice.option"),
            verticalAlignment = Alignment.CenterVertically,
          ) {
            RadioButton(selected = chosen == option.dataId, onClick = null)
            Spacer(Modifier.width(8.dp))
            Column {
              Text(formatted(option.number), style = MaterialTheme.typography.bodyLarge)
              option.label?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            }
          }
        }
      }
    },
    confirmButton = {
      Row(Modifier.semantics { testTagsAsResourceId = true }) {
        if (question.offerAlways) {
          TextButton(onClick = { number?.let { onAnswer(it, true) } }, enabled = number != null) { Text(stringResource(R.string.pixel_number_choice_always)) }
        }
        TextButton(onClick = { number?.let { onAnswer(it, false) } }, enabled = number != null, modifier = Modifier.testTag("number-choice.once")) {
          Text(stringResource(R.string.pixel_number_choice_once))
        }
      }
    },
    dismissButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.pixel_number_choice_cancel)) } },
  )
}
