package io.github.frozik.smartdialer.skins.pixel.calllog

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
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.calllog.presentation.HistoryActions
import io.github.frozik.smartdialer.feature.calllog.presentation.HistoryRow
import io.github.frozik.smartdialer.feature.calllog.presentation.HistoryState
import io.github.frozik.smartdialer.feature.calllog.presentation.LogRow
import io.github.frozik.smartdialer.feature.calllog.presentation.LoggedKind
import io.github.frozik.smartdialer.skins.pixel.LetterAvatar
import io.github.frozik.smartdialer.skins.pixel.LocalCallColors
import io.github.frozik.smartdialer.skins.pixel.R
import io.github.frozik.smartdialer.skins.pixel.formatted
import io.github.frozik.smartdialer.skins.pixel.groupShape

/** One number's calls: who at the top, each call a card, the green «Call» and the message button at the bottom. */
@Composable
internal fun PixelHistory(state: HistoryState, actions: HistoryActions, modifier: Modifier) {
  val colors = MaterialTheme.colorScheme
  Surface(modifier.fillMaxSize(), color = colors.surface) {
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
      Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        IconButton(onClick = actions::back, modifier = Modifier.testTag("history.back")) {
          Icon(painterResource(R.drawable.pixel_arrow_back), contentDescription = stringResource(R.string.pixel_log_back))
        }
        val contact = state.contact
        LetterAvatar(
          state.name,
          40.dp,
          photo = state.photo,
          modifier = contact?.let { Modifier.clip(CircleShape).clickable { actions.openContact(it) }.testTag("history.avatar") } ?: Modifier,
        )
        Spacer(Modifier.width(16.dp))
        Column(Modifier.weight(1f)) {
          Text(state.name ?: formatted(state.number), style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
          Text(
            listOfNotNull(
              state.place,
              formatted(state.number).takeIf {
                state.name != null
              },
            ).joinToString(" • "),
            style = MaterialTheme.typography.bodyLarge,
            color = colors.onSurfaceVariant,
            maxLines = 1,
          )
        }
        HistoryMenu(state, actions)
      }
      LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(12.dp)) {
        itemsIndexed(state.rows, key = { _, row -> row.id }) { index, row ->
          val shape = groupShape(index, state.rows.lastIndex)
          HistoryCard(row, Modifier.padding(bottom = 2.dp).clip(shape))
        }
      }
      Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(
          Modifier.size(width = 88.dp, height = 56.dp).clip(CircleShape).background(LocalCallColors.current.take).clickable { actions.call(state.number) }.testTag("history.call"),
          contentAlignment = Alignment.Center,
        ) {
          Icon(
            painterResource(R.drawable.pixel_call),
            contentDescription = stringResource(R.string.pixel_log_call, state.name ?: formatted(state.number)),
            tint = LocalCallColors.current.onAction,
          )
        }
        Spacer(Modifier.weight(1f))
        IconButton(onClick = { actions.message(state.number) }, modifier = Modifier.size(56.dp).clip(CircleShape).background(colors.surfaceContainerHigh)) {
          Icon(painterResource(R.drawable.pixel_message), contentDescription = stringResource(R.string.pixel_log_message))
        }
      }
    }
  }
}

@Composable
private fun HistoryCard(row: HistoryRow, modifier: Modifier) {
  val colors = MaterialTheme.colorScheme
  val tint = if (row.kind == LoggedKind.MISSED) colors.error else colors.onSurfaceVariant
  Row(modifier.fillMaxWidth().background(colors.surfaceContainer).padding(horizontal = 20.dp, vertical = 16.dp), verticalAlignment = Alignment.CenterVertically) {
    Icon(painterResource(iconOf(row.kind)), contentDescription = null, tint = tint)
    Spacer(Modifier.width(20.dp))
    Column(Modifier.weight(1f)) {
      Text(stringResource(nameOf(row.kind)), style = MaterialTheme.typography.titleMedium, color = colors.onSurface)
      Spacer(Modifier.height(2.dp))
      Text(row.time, style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant)
    }
    row.duration?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant) }
  }
}

/** ⋮ of the history: the number's own actions, the same the log's menu has, and deleting the whole history. */
@Composable
private fun HistoryMenu(state: HistoryState, actions: HistoryActions) {
  var open by remember { mutableStateOf(false) }
  var blocking by remember { mutableStateOf(false) }
  val number = state.number
  Box {
    IconButton(onClick = { open = true }, modifier = Modifier.testTag("history.more")) {
      Icon(painterResource(R.drawable.pixel_more), contentDescription = stringResource(R.string.pixel_call_more))
    }
    DropdownMenu(expanded = open, onDismissRequest = { open = false }) {
      Column(Modifier.semantics { testTagsAsResourceId = true }) {
        val item = @Composable { label: Int, tag: String, action: () -> Unit ->
          DropdownMenuItem(text = { Text(stringResource(label)) }, onClick = {
            open = false
            action()
          }, modifier = Modifier.testTag(tag))
        }
        item(R.string.pixel_log_copy, "history.menu.copy") { actions.copy(number) }
        item(R.string.pixel_contact_edit_before_call, "history.menu.edit") { actions.editBeforeCall(number) }
        if (state.contact == null) item(R.string.pixel_log_search_web, "history.menu.web") { actions.searchWeb(number) }
        if (state.blocked) {
          item(R.string.pixel_log_unblock, "history.menu.unblock") { actions.unblock(number) }
        } else {
          item(R.string.pixel_log_block, "history.menu.block") { blocking = true }
        }
        item(R.string.pixel_log_to_group, "history.menu.group") { actions.toGroup(number) }
        item(R.string.pixel_history_delete, "history.menu.delete") { actions.delete(LogRow(0, number, null, LoggedKind.INCOMING, 0, "", null)) }
      }
    }
  }
  if (blocking) BlockDialog(number, onBlock = actions::block, close = { blocking = false })
}
