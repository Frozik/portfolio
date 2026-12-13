package io.github.frozik.smartdialer.app.shell

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.app.R
import io.github.frozik.smartdialer.feature.screening.application.BookGroup
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** «To group…»: the user's groups as a sheet; picking one puts the number in it. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GroupSheet(screens: FilterScreens, number: String, onDone: () -> Unit) {
  val scope = rememberCoroutineScope()
  val groups by produceState<List<BookGroup>?>(null) { value = withContext(Dispatchers.IO) { screens.book.groups().orEmpty().filter { it.custom } } }
  ModalBottomSheet(onDismissRequest = onDone) {
    Column(Modifier.navigationBarsPadding().semantics { testTagsAsResourceId = true }.testTag("group-sheet")) {
      Text(stringResource(R.string.group_sheet_title, number), style = MaterialTheme.typography.titleLarge, modifier = Modifier.padding(horizontal = 24.dp, vertical = 8.dp))
      if (groups?.isEmpty() == true) Note(stringResource(R.string.group_sheet_none))
      groups.orEmpty().forEach { group ->
        Text(
          group.title(),
          style = MaterialTheme.typography.bodyLarge,
          modifier =
          Modifier.fillMaxWidth().clickable {
            scope.launch {
              withContext(Dispatchers.IO) { screens.book.addNumber(group.id, number) }
              onDone()
            }
          }.testTag("group-sheet.group").padding(horizontal = 24.dp, vertical = 16.dp),
        )
      }
    }
  }
}
