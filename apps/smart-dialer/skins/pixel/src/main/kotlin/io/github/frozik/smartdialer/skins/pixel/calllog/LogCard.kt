package io.github.frozik.smartdialer.skins.pixel.calllog

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.calllog.presentation.CallLogActions
import io.github.frozik.smartdialer.feature.calllog.presentation.LogRow
import io.github.frozik.smartdialer.feature.calllog.presentation.LoggedKind
import io.github.frozik.smartdialer.skins.pixel.LetterAvatar
import io.github.frozik.smartdialer.skins.pixel.R
import io.github.frozik.smartdialer.skins.pixel.formatted

private val TOP = RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp, bottomStart = 4.dp, bottomEnd = 4.dp)
private val MIDDLE = RoundedCornerShape(4.dp)
private val BOTTOM = RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp, bottomStart = 20.dp, bottomEnd = 20.dp)
private val ONLY = RoundedCornerShape(20.dp)

/** One line of the log: a tap opens its actions in place, a long press its menu, the avatar the caller's card. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
internal fun LogCard(row: LogRow, open: Boolean, onToggle: () -> Unit, actions: CallLogActions, modifier: Modifier) {
  val colors = MaterialTheme.colorScheme
  var menu by remember { mutableStateOf(false) }
  var blocking by remember { mutableStateOf(false) }
  Box {
    Column(
      modifier.fillMaxWidth().background(colors.surfaceContainer).combinedClickable(onClick = onToggle, onLongClick = {
        if (row.number !=
          null
        ) {
          menu = true
        }
      }).testTag("log.row"),
    ) {
      Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 4.dp, top = 12.dp, bottom = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        Avatar(row, onToggle, actions)
        Spacer(Modifier.width(16.dp))
        Column(Modifier.weight(1f)) { Lines(row) }
        row.number?.let { number ->
          IconButton(onClick = { actions.call(number) }, modifier = Modifier.size(48.dp).testTag("log.call")) {
            Icon(painterResource(R.drawable.pixel_call), contentDescription = stringResource(R.string.pixel_log_call, row.name ?: formatted(number)), tint = colors.onSurface)
          }
        }
      }
      if (open && row.number != null) OpenActions(row, row.number.orEmpty(), actions)
    }
    DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
      Column(Modifier.semantics { testTagsAsResourceId = true }) { Menu(row, actions, onBlock = { blocking = true }, close = { menu = false }) }
    }
  }
  if (blocking) BlockDialog(row.number.orEmpty(), onBlock = { actions.block(it) }, close = { blocking = false })
}

@Composable
private fun Avatar(row: LogRow, onToggle: () -> Unit, actions: CallLogActions) {
  val contact = row.contact
  val tap = Modifier.clip(CircleShape).clickable(onClick = { if (contact != null) actions.openContact(contact) else onToggle() }).testTag("log.avatar")
  if (row.blocked) {
    Box(tap.size(48.dp).background(MaterialTheme.colorScheme.errorContainer), contentAlignment = Alignment.Center) {
      Icon(painterResource(R.drawable.pixel_block), contentDescription = stringResource(R.string.pixel_log_blocked), tint = MaterialTheme.colorScheme.onErrorContainer)
    }
  } else {
    LetterAvatar(row.name, 48.dp, photo = row.photo, modifier = tap)
  }
}

@Composable
private fun Lines(row: LogRow) {
  val colors = MaterialTheme.colorScheme
  val missed = row.kind == LoggedKind.MISSED
  Row(verticalAlignment = Alignment.CenterVertically) {
    Text(
      row.name ?: row.number?.let(::formatted) ?: stringResource(R.string.pixel_call_unknown),
      style = MaterialTheme.typography.titleLarge,
      color = colors.onSurface,
      maxLines = 1,
      overflow = TextOverflow.Ellipsis,
      modifier = Modifier.weight(1f, fill = false),
    )
    if (row.count > 1) Text(" (${row.count})", style = MaterialTheme.typography.titleLarge, color = colors.onSurfaceVariant)
  }
  Row(verticalAlignment = Alignment.CenterVertically) {
    val tint = if (missed) colors.error else colors.onSurfaceVariant
    Icon(painterResource(iconOf(row.kind)), contentDescription = stringResource(nameOf(row.kind)), tint = tint, modifier = Modifier.size(18.dp))
    Spacer(Modifier.width(8.dp))
    Text(
      listOfNotNull(
        stringResource(R.string.pixel_log_blocked).takeIf { row.blocked },
        row.filtered?.group,
        row.filtered?.let { stringResource(if (it.rejected) R.string.pixel_log_filter_rejected else R.string.pixel_log_filter_silent) },
        row.place,
        row.time,
      ).joinToString(" • "),
      style = MaterialTheme.typography.bodyLarge,
      color = tint,
      maxLines = 1,
      overflow = TextOverflow.Ellipsis,
    )
  }
  row.sim?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant, maxLines = 1) }
}

@Composable
private fun OpenActions(row: LogRow, number: String, actions: CallLogActions) {
  val items =
    buildList {
      if (row.blocked) add(Triple(R.drawable.pixel_block, R.string.pixel_log_unblock) { actions.unblock(number) })
      if (row.contact == null && !row.blocked) add(Triple(R.drawable.pixel_person_add, R.string.pixel_log_add_contact) { actions.addContact(number) })
      add(Triple(R.drawable.pixel_message, R.string.pixel_log_message) { actions.message(number) })
      add(Triple(R.drawable.pixel_history, R.string.pixel_log_history) { actions.history(number) })
      if (row.contact == null) add(Triple(R.drawable.pixel_search, R.string.pixel_log_search_web) { actions.searchWeb(number) })
    }
  Column(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 16.dp)) {
    items.forEachIndexed { index, (icon, label, action) ->
      val shape =
        when {
          items.size == 1 -> ONLY
          index == 0 -> TOP
          index == items.lastIndex -> BOTTOM
          else -> MIDDLE
        }
      if (index > 0) Spacer(Modifier.height(2.dp))
      CardAction(icon, label, shape, action, Modifier.testTag(if (label == R.string.pixel_log_history) "log.action.history" else "log.action"))
    }
  }
}

@Composable
private fun Menu(row: LogRow, actions: CallLogActions, onBlock: () -> Unit, close: () -> Unit) {
  val number = row.number ?: return
  Text(formatted(number), style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp))
  val item = @Composable { icon: Int, label: Int, tag: String, action: () -> Unit ->
    DropdownMenuItem(
      text = { Text(stringResource(label)) },
      leadingIcon = { Icon(painterResource(icon), contentDescription = null) },
      onClick = {
        close()
        action()
      },
      modifier = Modifier.testTag(tag),
    )
  }
  item(R.drawable.pixel_content_copy, R.string.pixel_log_copy, "log.menu.copy") { actions.copy(number) }
  item(R.drawable.pixel_edit, R.string.pixel_contact_edit_before_call, "log.menu.edit") { actions.editBeforeCall(number) }
  if (row.blocked) {
    item(R.drawable.pixel_block, R.string.pixel_log_unblock, "log.menu.unblock") { actions.unblock(number) }
  } else {
    item(R.drawable.pixel_block, R.string.pixel_log_block, "log.menu.block", onBlock)
  }
  item(R.drawable.pixel_person_add, R.string.pixel_log_to_group, "log.menu.group") { actions.toGroup(number) }
  item(R.drawable.pixel_delete, R.string.pixel_log_delete, "log.menu.delete") { actions.delete(row) }
}

@Composable
internal fun BlockDialog(number: String, onBlock: (String) -> Unit, close: () -> Unit) {
  AlertDialog(
    onDismissRequest = close,
    title = { Text(stringResource(R.string.pixel_log_block_title)) },
    text = {
      Column {
        Text("‪${formatted(number)}‬", style = MaterialTheme.typography.bodyLarge)
        Spacer(Modifier.height(8.dp))
        Text(stringResource(R.string.pixel_log_block_text))
      }
    },
    confirmButton = {
      TextButton(onClick = {
        close()
        onBlock(number)
      }, modifier = Modifier.semantics { testTagsAsResourceId = true }.testTag("log.block.confirm")) { Text(stringResource(R.string.pixel_log_block_confirm)) }
    },
    dismissButton = { TextButton(onClick = close) { Text(stringResource(R.string.pixel_number_choice_cancel)) } },
  )
}

@Composable
private fun CardAction(icon: Int, label: Int, shape: RoundedCornerShape, onClick: () -> Unit, modifier: Modifier) {
  Row(
    modifier.fillMaxWidth().clip(shape).background(MaterialTheme.colorScheme.surfaceContainerHigh).clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 18.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Icon(painterResource(icon), contentDescription = null, tint = MaterialTheme.colorScheme.onSurface)
    Spacer(Modifier.width(20.dp))
    Text(stringResource(label), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurface)
  }
}
