package io.github.frozik.smartdialer.app.shell

import android.text.format.DateUtils
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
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
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.app.R
import io.github.frozik.smartdialer.feature.calllog.domain.CallLogEntry
import io.github.frozik.smartdialer.feature.screening.application.BookGroup
import io.github.frozik.smartdialer.feature.screening.application.DecisionLine
import io.github.frozik.smartdialer.feature.screening.application.FilterBook
import io.github.frozik.smartdialer.feature.screening.application.FilterPause
import io.github.frozik.smartdialer.feature.screening.application.GateRules
import io.github.frozik.smartdialer.feature.screening.application.GroupDoes
import io.github.frozik.smartdialer.feature.screening.application.RecentDecisions
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

private const val DECISIONS_SHOWN = 50

/** Without «back», the title starts where the rows do. */
private val TITLE_INSET = 20.dp

/** What the filter's screens read and change: the groups, and the journal of decisions. */
class FilterScreens(
  val book: FilterBook,
  val decisions: RecentDecisions,
  val pause: FilterPause,
  val rules: GateRules,
  val seen: () -> Unit,
  /** A group's calls from the phone's log, newest first. */
  val calls: (String) -> Flow<List<CallLogEntry>> = { emptyFlow() },
)

/** The filter: its groups in the order they are weighed, each switched on or off here, and the latest decisions. */
@Composable
fun FilterScreen(screens: FilterScreens, onGroup: (String) -> Unit, onBack: (() -> Unit)?) {
  val scope = rememberCoroutineScope()
  var revision by remember { mutableIntStateOf(0) }
  var creating by rememberSaveable { mutableStateOf(false) }
  var checking by rememberSaveable { mutableStateOf(false) }
  LaunchedEffect(Unit) { withContext(Dispatchers.IO) { screens.seen() } }
  val groups by produceState<List<BookGroup>?>(null, revision) { value = withContext(Dispatchers.IO) { screens.book.groups() } }
  val decisions by produceState(emptyList<DecisionLine>(), revision) { value = withContext(Dispatchers.IO) { screens.decisions.latest(DECISIONS_SHOWN) } }
  val change = { edit: () -> Unit ->
    scope.launch {
      withContext(Dispatchers.IO) { edit() }
      revision++
    }
    Unit
  }
  val names = groups.orEmpty().associate { it.id to it.title() }
  val pausedUntil by produceState<Long?>(null, revision) { value = withContext(Dispatchers.IO) { screens.pause.untilMs() } }
  FilterPage(R.string.filter_title, onBack) {
    item { PauseRow(pausedUntil) { until -> change { if (until == null) screens.pause.resume() else screens.pause.pauseUntil(until) } } }
    item { Heading(R.string.filter_groups) }
    if (groups == null) item { Note(stringResource(R.string.filter_no_rules)) }
    items(groups.orEmpty(), key = { it.id }) { group -> GroupRow(group, onOpen = { onGroup(group.id) }, onSwitch = { on -> change { screens.book.setOff(group.id, !on) } }) }
    item {
      TextButton(onClick = { creating = true }, modifier = Modifier.padding(horizontal = 12.dp).testTag("filter.add-group")) { Text(stringResource(R.string.filter_add_group)) }
    }
    item { TextButton(onClick = { checking = true }, modifier = Modifier.padding(horizontal = 12.dp).testTag("filter.check")) { Text(stringResource(R.string.filter_check)) } }
    item { Heading(R.string.filter_decisions) }
    if (decisions.isEmpty()) item { Note(stringResource(R.string.filter_no_decisions)) }
    items(decisions, key = { it.atMs }) { DecisionRow(it, names[it.groupId]) }
  }
  if (checking) CheckDialog(screens.rules, names, onDismiss = { checking = false })
  if (creating) {
    NameDialog(R.string.filter_add_group, initial = "", onDone = { name ->
      creating = false
      change { screens.book.addGroup(name, GroupDoes.REJECTS) }
    }, onDismiss = { creating = false })
  }
}

@Composable
internal fun BookGroup.title(): String = when (kind) {
  "MY_CONTACTS" -> stringResource(R.string.filter_my_contacts)
  "STRANGERS" -> stringResource(R.string.filter_strangers)
  else -> name
}

@Composable
private fun GroupRow(group: BookGroup, onOpen: () -> Unit, onSwitch: (Boolean) -> Unit) {
  val details =
    listOfNotNull(
      stringResource(if (group.does == GroupDoes.REJECTS) R.string.filter_rejects else R.string.filter_rings),
      stringResource(R.string.filter_members, group.members.size).takeIf { group.custom },
      stringResource(R.string.filter_conditional).takeIf { group.conditional },
    ).joinToString(" · ")
  Row(Modifier.fillMaxWidth().clickable(onClick = onOpen).testTag("filter.group").padding(horizontal = 24.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
    Column(Modifier.weight(1f)) {
      Text(group.title(), style = MaterialTheme.typography.bodyLarge)
      Text(details, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
    Switch(checked = !group.off, onCheckedChange = onSwitch, modifier = Modifier.testTag("filter.group.switch"))
  }
}

@Composable
private fun DecisionRow(decision: DecisionLine, group: String?) {
  val verdict =
    when (decision.verdict) {
      "REJECT" -> stringResource(R.string.filter_verdict_rejected)
      "SILENT" -> stringResource(R.string.filter_verdict_silent)
      else -> stringResource(R.string.filter_verdict_rang)
    }
  val time = DateUtils.getRelativeTimeSpanString(decision.atMs, System.currentTimeMillis(), DateUtils.MINUTE_IN_MILLIS).toString()
  Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 12.dp)) {
    Text(decision.number ?: stringResource(R.string.filter_hidden_number), style = MaterialTheme.typography.bodyLarge)
    Text(listOfNotNull(verdict, group, time).joinToString(" · "), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
  }
}

/** A page of the filter: «back», the title, the list. */
@Composable
internal fun FilterPage(title: Int, onBack: (() -> Unit)?, content: androidx.compose.foundation.lazy.LazyListScope.() -> Unit) {
  Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.surface) {
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
      Row(Modifier.fillMaxWidth().padding(4.dp), verticalAlignment = Alignment.CenterVertically) {
        onBack?.let { back ->
          IconButton(onClick = back, modifier = Modifier.testTag("filter.back")) {
            Icon(painterResource(R.drawable.settings_back), contentDescription = stringResource(R.string.settings_back))
          }
        }
        Text(stringResource(title), style = MaterialTheme.typography.titleLarge, modifier = Modifier.padding(start = if (onBack == null) TITLE_INSET else 0.dp))
      }
      LazyColumn(Modifier.fillMaxSize().testTag("filter.screen"), content = content)
    }
  }
}

@Composable
internal fun Heading(label: Int) {
  Text(
    stringResource(label),
    style = MaterialTheme.typography.titleSmall,
    color = MaterialTheme.colorScheme.primary,
    modifier = Modifier.padding(start = 24.dp, top = 24.dp, bottom = 8.dp),
  )
}

@Composable
internal fun Note(text: String) {
  Text(text, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(horizontal = 24.dp, vertical = 8.dp))
}

/** How long «Pause» stops the filter: an hour, the time a meeting or a delivery takes. */
private const val PAUSE_MS = 60 * 60 * 1000L

/** Whether the filter works, or every call rings until the pause ends; the switch between the two. */
@Composable
private fun PauseRow(pausedUntil: Long?, onChange: (Long?) -> Unit) {
  val until = pausedUntil?.let { DateUtils.formatDateTime(androidx.compose.ui.platform.LocalContext.current, it, DateUtils.FORMAT_SHOW_TIME) }
  Row(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
    Text(
      if (until == null) stringResource(R.string.filter_working) else stringResource(R.string.filter_paused_until, until),
      style = MaterialTheme.typography.bodyLarge,
      modifier = Modifier.weight(1f).testTag("filter.pause.state"),
    )
    TextButton(onClick = { onChange(if (pausedUntil == null) System.currentTimeMillis() + PAUSE_MS else null) }, modifier = Modifier.testTag("filter.pause")) {
      Text(stringResource(if (pausedUntil == null) R.string.filter_pause else R.string.filter_resume))
    }
  }
}
