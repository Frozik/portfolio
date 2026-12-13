package io.github.frozik.smartdialer.app.shell

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.app.R
import io.github.frozik.smartdialer.feature.screening.application.GateRules
import io.github.frozik.smartdialer.feature.screening.application.Judgement
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** «Check a number»: which group a call from it — with this name, if one is given — would fall into now, and what the group would do. */
@Composable
internal fun CheckDialog(rules: GateRules, names: Map<String, String>, onDismiss: () -> Unit) {
  val scope = rememberCoroutineScope()
  var number by rememberSaveable { mutableStateOf("") }
  var name by rememberSaveable { mutableStateOf("") }
  var answer by rememberSaveable { mutableStateOf<String?>(null) }
  val noRules = stringResource(R.string.filter_no_rules)
  val rejects = stringResource(R.string.filter_check_rejects)
  val rings = stringResource(R.string.filter_check_rings)
  AlertDialog(
    onDismissRequest = onDismiss,
    title = { Text(stringResource(R.string.filter_check)) },
    text = {
      Column(Modifier.semantics { testTagsAsResourceId = true }) {
        OutlinedTextField(number, {
          number = it
        }, singleLine = true, label = { Text(stringResource(R.string.filter_check_number)) }, modifier = Modifier.testTag("filter.check.number"))
        OutlinedTextField(name, { name = it }, singleLine = true, label = { Text(stringResource(R.string.filter_check_name)) }, modifier = Modifier.padding(top = 8.dp))
        answer?.let { Text(it, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(top = 16.dp).testTag("filter.check.answer")) }
      }
    },
    confirmButton = {
      TextButton(onClick = {
        scope.launch {
          val judgement = withContext(Dispatchers.IO) { rules.judge(number.trim(), name.trim().ifEmpty { null }) }
          answer = judgement?.let { said(it, names, rejects, rings) } ?: noRules
        }
      }, enabled = number.isNotBlank(), modifier = Modifier.semantics { testTagsAsResourceId = true }.testTag("filter.check.go")) { Text(stringResource(R.string.filter_check_go)) }
    },
    dismissButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.filter_done)) } },
  )
}

private fun said(judgement: Judgement, names: Map<String, String>, rejects: String, rings: String): String =
  listOfNotNull(names[judgement.groupId]?.takeIf { it.isNotBlank() }, if (judgement.letsThrough) rings else rejects).joinToString(": ")
