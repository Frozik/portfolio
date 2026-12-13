package io.github.frozik.smartdialer.app.shell

import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.frozik.smartdialer.app.R
import io.github.frozik.smartdialer.feature.calllog.domain.CallLogEntry
import io.github.frozik.smartdialer.feature.screening.application.BookGroup
import io.github.frozik.smartdialer.feature.screening.application.GroupDoes
import io.github.frozik.smartdialer.feature.screening.application.MemberView
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** The newest calls a group shows before «all calls». */
private const val CALLS_FIRST = 10

/** One group: what it does with a call, who is in it, its name; the two fixed groups only do. */
@Composable
fun FilterGroupScreen(screens: FilterScreens, groupId: String, onBack: () -> Unit) {
  val scope = rememberCoroutineScope()
  var revision by remember { mutableIntStateOf(0) }
  var adding by rememberSaveable { mutableStateOf<MemberKind?>(null) }
  var renaming by rememberSaveable { mutableStateOf(false) }
  var refused by rememberSaveable { mutableStateOf(false) }
  var allCalls by rememberSaveable { mutableStateOf(false) }
  val group by produceState<BookGroup?>(null, revision) { value = withContext(Dispatchers.IO) { screens.book.groups()?.firstOrNull { it.id == groupId } } }
  val change = { edit: () -> Unit ->
    scope.launch {
      withContext(Dispatchers.IO) { edit() }
      revision++
    }
    Unit
  }
  val calls by remember(groupId) { screens.calls(groupId) }.collectAsStateWithLifecycle(null)
  val shown = group ?: return
  FilterPage(R.string.filter_group, onBack) {
    item { Text(shown.title(), style = MaterialTheme.typography.headlineSmall, modifier = Modifier.padding(horizontal = 24.dp, vertical = 8.dp)) }
    item { Does(shown.does) { does -> change { screens.book.setDoes(groupId, does) } } }
    if (!shown.conditional || shown.schedule != null) item { ScheduleRow(shown.schedule) { schedule -> change { screens.book.setSchedule(groupId, schedule) } } }
    groupCalls(calls, allCalls) { allCalls = true }
    if (shown.custom) {
      customGroup(
        shown,
        onRemove = { member -> change { screens.book.removeMember(groupId, member.id) } },
        onReply = { text -> change { screens.book.setReply(groupId, text) } },
        actions = {
          GroupActions(onAdd = { adding = it }, onRename = { renaming = true }, onDelete = {
            change { screens.book.delete(groupId) }
            onBack()
          })
        },
      )
    }
  }
  adding?.let { kind ->
    MemberDialog(kind, refused, onDone = { text ->
      scope.launch {
        val refusal = withContext(Dispatchers.IO) { if (kind == MemberKind.NAME) screens.book.addNameMask(groupId, text) else screens.book.addNumber(groupId, text) }
        refused = refusal != null
        if (refusal == null) adding = null
        revision++
      }
    }, onDismiss = {
      adding = null
      refused = false
    })
  }
  if (renaming) {
    NameDialog(R.string.filter_group_rename, initial = shown.name, onDone = { name ->
      renaming = false
      change { screens.book.rename(groupId, name) }
    }, onDismiss = { renaming = false })
  }
}

/** The group's calls, newest first: the first [CALLS_FIRST] until «all calls» is asked for. */
private fun LazyListScope.groupCalls(calls: List<CallLogEntry>?, allCalls: Boolean, onAllCalls: () -> Unit) {
  item { Heading(R.string.filter_group_calls) }
  val found = calls ?: return
  if (found.isEmpty()) item { Note(stringResource(R.string.filter_group_no_calls)) }
  items(if (allCalls) found else found.take(CALLS_FIRST), key = { it.id }) { GroupCallRow(it) }
  if (!allCalls && found.size > CALLS_FIRST) {
    item {
      TextButton(onClick = onAllCalls, modifier = Modifier.padding(horizontal = 12.dp).testTag("filter.group.all-calls")) {
        Text(stringResource(R.string.filter_group_all_calls, found.size))
      }
    }
  }
}

/** What only a custom group has: its members, its SMS reply and the actions on it. */
private fun LazyListScope.customGroup(group: BookGroup, onRemove: (MemberView) -> Unit, onReply: (String) -> Unit, actions: @Composable () -> Unit) {
  item { Heading(R.string.filter_group_members) }
  if (group.members.isEmpty()) item { Note(stringResource(R.string.filter_group_empty)) }
  items(group.members, key = { it.id }) { member -> MemberRow(member) { onRemove(member) } }
  item { ReplyRow(group.replyText, onReply) }
  item { actions() }
}

@Composable
private fun Does(does: GroupDoes, onChange: (GroupDoes) -> Unit) {
  val options = listOf(GroupDoes.RINGS to R.string.filter_rings, GroupDoes.REJECTS to R.string.filter_rejects)
  SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 8.dp)) {
    options.forEachIndexed { index, (option, label) ->
      SegmentedButton(
        selected = does == option,
        onClick = { onChange(option) },
        shape = SegmentedButtonDefaults.itemShape(index, options.size),
        modifier = Modifier.testTag("filter.group.does.${option.name.lowercase()}"),
      ) { Text(stringResource(label)) }
    }
  }
}

@Composable
private fun MemberRow(member: MemberView, onRemove: () -> Unit) {
  val text =
    when (member) {
      is MemberView.Number -> "+${member.digits}" + if (member.pool) "*" else ""
      is MemberView.Contact -> member.name
      is MemberView.Special -> member.mask.lowercase()
      is MemberView.Pattern -> member.regex
      is MemberView.Name -> stringResource(R.string.filter_member_name, member.pattern)
    }
  Row(Modifier.fillMaxWidth().testTag("filter.member").padding(start = 24.dp, end = 8.dp), verticalAlignment = Alignment.CenterVertically) {
    Text(text, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
    IconButton(onClick = onRemove, modifier = Modifier.testTag("filter.member.remove")) {
      Icon(painterResource(R.drawable.filter_remove), contentDescription = stringResource(R.string.filter_member_remove))
    }
  }
}

/** What a custom group offers under its members: adding a number or a name mask, renaming, deleting. */
@Composable
private fun GroupActions(onAdd: (MemberKind) -> Unit, onRename: () -> Unit, onDelete: () -> Unit) {
  Column {
    TextButton(onClick = {
      onAdd(MemberKind.NUMBER)
    }, modifier = Modifier.padding(horizontal = 12.dp).testTag("filter.group.add-number")) { Text(stringResource(R.string.filter_group_add_number)) }
    TextButton(onClick = {
      onAdd(MemberKind.NAME)
    }, modifier = Modifier.padding(horizontal = 12.dp).testTag("filter.group.add-name")) { Text(stringResource(R.string.filter_group_add_name)) }
    TextButton(onClick = onRename, modifier = Modifier.padding(horizontal = 12.dp)) { Text(stringResource(R.string.filter_group_rename)) }
    TextButton(onClick = onDelete, modifier = Modifier.padding(horizontal = 12.dp).testTag("filter.group.delete")) {
      Text(stringResource(R.string.filter_group_delete), color = MaterialTheme.colorScheme.error)
    }
  }
}

/** What a new member of a group is: a number or a pool, or a mask of the caller's name. */
private enum class MemberKind {
  NUMBER,
  NAME,
}

@Composable
private fun MemberDialog(kind: MemberKind, refused: Boolean, onDone: (String) -> Unit, onDismiss: () -> Unit) {
  var text by rememberSaveable { mutableStateOf("") }
  val byName = kind == MemberKind.NAME
  AlertDialog(
    onDismissRequest = onDismiss,
    title = { Text(stringResource(if (byName) R.string.filter_group_add_name else R.string.filter_group_add_number)) },
    text = {
      Column(Modifier.semantics { testTagsAsResourceId = true }) {
        OutlinedTextField(
          text,
          onValueChange = { text = it },
          singleLine = true,
          isError = refused,
          supportingText = {
            val hint =
              when {
                refused && byName -> R.string.filter_name_refused
                refused -> R.string.filter_number_refused
                byName -> R.string.filter_name_hint
                else -> R.string.filter_number_hint
              }
            Text(stringResource(hint))
          },
          keyboardOptions = KeyboardOptions(keyboardType = if (byName) KeyboardType.Text else KeyboardType.Phone),
          modifier = Modifier.testTag("filter.number.field"),
        )
      }
    },
    confirmButton = {
      TextButton(onClick = { onDone(text) }, enabled = text.isNotBlank(), modifier = Modifier.semantics { testTagsAsResourceId = true }.testTag("filter.number.add")) {
        Text(stringResource(R.string.filter_add))
      }
    },
    dismissButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.settings_cancel)) } },
  )
}

/** A name for a new group, or a group's new name. */
@Composable
internal fun NameDialog(title: Int, initial: String, onDone: (String) -> Unit, onDismiss: () -> Unit) {
  var name by rememberSaveable { mutableStateOf(initial) }
  AlertDialog(
    onDismissRequest = onDismiss,
    title = { Text(stringResource(title)) },
    text = {
      Column(Modifier.semantics { testTagsAsResourceId = true }) {
        OutlinedTextField(name, onValueChange = { name = it }, singleLine = true, modifier = Modifier.testTag("filter.name.field"))
      }
    },
    confirmButton = {
      TextButton(onClick = { onDone(name) }, enabled = name.isNotBlank(), modifier = Modifier.semantics { testTagsAsResourceId = true }.testTag("filter.name.done")) {
        Text(stringResource(R.string.filter_done))
      }
    },
    dismissButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.settings_cancel)) } },
  )
}

/** The group's SMS to a contact it turns away: shown, changed in a dialog; the first one asks for the right to send SMS. */
@Composable
private fun ReplyRow(text: String, onChange: (String) -> Unit) {
  var editing by rememberSaveable { mutableStateOf(false) }
  val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {}
  Column(Modifier.fillMaxWidth().clickable { editing = true }.testTag("filter.group.reply").padding(horizontal = 24.dp, vertical = 12.dp)) {
    Text(stringResource(R.string.filter_reply), style = MaterialTheme.typography.bodyLarge)
    Text(text.ifBlank { stringResource(R.string.filter_reply_none) }, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
  }
  if (editing) {
    NameDialog(R.string.filter_reply, initial = text, onDone = { written ->
      editing = false
      onChange(written)
      if (written.isNotBlank()) permission.launch(Manifest.permission.SEND_SMS)
    }, onDismiss = { editing = false })
  }
}
