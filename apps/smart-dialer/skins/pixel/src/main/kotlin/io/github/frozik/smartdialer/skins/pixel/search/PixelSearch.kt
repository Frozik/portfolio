package io.github.frozik.smartdialer.skins.pixel.search

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.search.presentation.SearchActions
import io.github.frozik.smartdialer.feature.search.presentation.SearchSkin
import io.github.frozik.smartdialer.feature.search.presentation.SearchState
import io.github.frozik.smartdialer.skins.pixel.ContactLine
import io.github.frozik.smartdialer.skins.pixel.ContactRow
import io.github.frozik.smartdialer.skins.pixel.ListAction
import io.github.frozik.smartdialer.skins.pixel.R
import io.github.frozik.smartdialer.skins.pixel.formatted
import io.github.frozik.smartdialer.skins.pixel.groupShape

private const val NUMBER_SIGNS = "+0123456789 -()"

/** Google Phone's search: the capsule on Home that opens it, then the field with the contacts found as grouped cards. */
object PixelSearch : SearchSkin {
  @Composable
  override fun Bar(onOpen: () -> Unit, onMenu: () -> Unit, modifier: Modifier) {
    Row(
      modifier
        .fillMaxWidth()
        .padding(horizontal = 12.dp, vertical = 8.dp)
        .height(56.dp)
        .clip(CircleShape)
        .background(MaterialTheme.colorScheme.surfaceContainerHigh)
        .clickable(onClick = onOpen)
        .testTag("search.bar")
        .padding(horizontal = 4.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      IconButton(onClick = onMenu, modifier = Modifier.testTag("shell.menu")) {
        Icon(painterResource(R.drawable.pixel_menu), contentDescription = stringResource(R.string.pixel_menu), tint = MaterialTheme.colorScheme.onSurfaceVariant)
      }
      Spacer(Modifier.width(8.dp))
      Text(stringResource(R.string.pixel_search_hint), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
  }

  @Composable
  override fun Search(state: SearchState, actions: SearchActions, modifier: Modifier) {
    val focus = remember { FocusRequester() }
    val field = rememberTextFieldState(state.query)
    LaunchedEffect(Unit) { focus.requestFocus() }
    LaunchedEffect(field) { snapshotFlow { field.text.toString() }.collect(actions::type) }
    Surface(modifier.fillMaxSize(), color = MaterialTheme.colorScheme.surface) {
      Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(
          Modifier.padding(12.dp).fillMaxWidth().height(56.dp).clip(CircleShape).background(MaterialTheme.colorScheme.surfaceContainerHigh).padding(horizontal = 4.dp),
          verticalAlignment = Alignment.CenterVertically,
        ) {
          IconButton(onClick = actions::back, modifier = Modifier.testTag("search.back")) {
            Icon(painterResource(R.drawable.pixel_arrow_back), contentDescription = stringResource(R.string.pixel_log_back))
          }
          Box(Modifier.weight(1f)) {
            if (state.query.isEmpty()) {
              Text(stringResource(R.string.pixel_search_hint), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            BasicTextField(
              field,
              lineLimits = TextFieldLineLimits.SingleLine,
              textStyle = MaterialTheme.typography.titleMedium.copy(color = MaterialTheme.colorScheme.onSurface),
              cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
              modifier = Modifier.fillMaxWidth().focusRequester(focus).testTag("search.field"),
            )
          }
        }
        LazyColumn(contentPadding = PaddingValues(horizontal = 12.dp)) {
          itemsIndexed(state.found, key = { _, found -> "${found.contactId}-${found.number}" }) { index, found ->
            ContactRow(
              ContactLine(found.name, found.nameMatch, found.label, found.number, found.photo),
              onCall = { actions.call(found.number) },
              modifier = Modifier.padding(bottom = 2.dp).clip(groupShape(index, state.found.lastIndex)),
              onAvatar = found.contact?.let { contact -> { actions.openContact(contact) } },
            )
          }
          val number = state.query.trim()
          if (number.isNotEmpty() && number.all { it in NUMBER_SIGNS }) {
            item {
              ListAction(R.drawable.pixel_call, stringResource(R.string.pixel_search_call_number, formatted(number)), { actions.call(number) }, Modifier.padding(top = 8.dp))
            }
          } else if (state.query.isNotBlank() && state.found.isEmpty()) {
            item {
              Text(
                stringResource(R.string.pixel_search_none),
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(24.dp),
              )
            }
          }
        }
      }
    }
  }
}
