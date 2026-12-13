package io.github.frozik.smartdialer.app.shell

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.app.R
import io.github.frozik.smartdialer.feature.screening.domain.WeeklySchedule
import java.time.DayOfWeek
import java.time.format.TextStyle
import java.util.Locale

private const val MINUTES_PER_HOUR = 60
private val WORKING_DAYS = setOf(DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY)
private const val NINE = 9 * MINUTES_PER_HOUR
private const val END_OF_DAY = 24 * MINUTES_PER_HOUR
private const val EIGHTEEN = 18 * MINUTES_PER_HOUR

/** «When it is in force»: always, or on the schedule shown; a tap changes it. */
@Composable
internal fun ScheduleRow(schedule: WeeklySchedule?, onChange: (WeeklySchedule?) -> Unit) {
  var editing by rememberSaveable { mutableStateOf(false) }
  val locale = LocalContext.current.resources.configuration.locales[0]
  Column(Modifier.fillMaxWidth().clickable { editing = true }.testTag("filter.group.schedule").padding(horizontal = 24.dp, vertical = 12.dp)) {
    Text(stringResource(R.string.filter_schedule), style = MaterialTheme.typography.bodyLarge)
    Text(
      schedule?.let {
        said(it, locale)
      } ?: stringResource(R.string.filter_schedule_always),
      style = MaterialTheme.typography.bodyMedium,
      color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
  }
  if (editing) {
    ScheduleDialog(schedule, locale, onDone = { chosen ->
      editing = false
      onChange(chosen)
    }, onDismiss = { editing = false })
  }
}

@Composable
private fun ScheduleDialog(schedule: WeeklySchedule?, locale: Locale, onDone: (WeeklySchedule?) -> Unit, onDismiss: () -> Unit) {
  var days by rememberSaveable { mutableStateOf((schedule?.days ?: WORKING_DAYS).map { it.value }.toSet()) }
  var from by rememberSaveable { mutableStateOf(clock(schedule?.fromMinute ?: NINE)) }
  var to by rememberSaveable { mutableStateOf(clock(schedule?.toMinute ?: EIGHTEEN)) }
  val chosen = minuteOf(from)?.let { start ->
    minuteOf(to)?.let { end -> runCatching { WeeklySchedule(days.map(DayOfWeek::of).toSet(), start, end) }.getOrNull() }
  }?.takeIf { days.isNotEmpty() }
  AlertDialog(
    onDismissRequest = onDismiss,
    title = { Text(stringResource(R.string.filter_schedule)) },
    text = {
      Column(Modifier.semantics { testTagsAsResourceId = true }) {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
          DayOfWeek.entries.forEach { day ->
            FilterChip(selected = day.value in days, onClick = {
              days = if (day.value in
                days
              ) {
                days - day.value
              } else {
                days + day.value
              }
            }, label = { Text(day.getDisplayName(TextStyle.SHORT, locale)) })
          }
        }
        Row(Modifier.padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          OutlinedTextField(from, {
            from = it
          }, singleLine = true, label = { Text(stringResource(R.string.filter_schedule_from)) }, modifier = Modifier.weight(1f).testTag("filter.schedule.from"))
          OutlinedTextField(to, {
            to = it
          }, singleLine = true, label = { Text(stringResource(R.string.filter_schedule_to)) }, modifier = Modifier.weight(1f).testTag("filter.schedule.to"))
        }
      }
    },
    confirmButton = {
      TextButton(onClick = {
        onDone(chosen)
      }, enabled = chosen != null, modifier = Modifier.semantics { testTagsAsResourceId = true }.testTag("filter.schedule.done")) { Text(stringResource(R.string.filter_done)) }
    },
    dismissButton = {
      TextButton(onClick = {
        onDone(null)
      }, modifier = Modifier.semantics { testTagsAsResourceId = true }.testTag("filter.schedule.always")) { Text(stringResource(R.string.filter_schedule_always)) }
    },
  )
}

private fun said(schedule: WeeklySchedule, locale: Locale): String =
  "${schedule.days.sortedBy { it.value }.joinToString(", ") { it.getDisplayName(TextStyle.SHORT, locale) }} ${clock(schedule.fromMinute)}–${clock(schedule.toMinute)}"

private fun clock(minute: Int): String = "%02d:%02d".format(Locale.ROOT, minute / MINUTES_PER_HOUR, minute % MINUTES_PER_HOUR)

/** `9:30` or `09:30` → minutes of the day; `24:00` ends a day. */
private fun minuteOf(text: String): Int? {
  val (hours, minutes) = text.trim().split(":").takeIf { it.size == 2 } ?: return null
  val minute = (hours.toIntOrNull() ?: return null) * MINUTES_PER_HOUR + (minutes.toIntOrNull() ?: return null)
  return minute.takeIf { (minutes.toIntOrNull() ?: 0) < MINUTES_PER_HOUR && it in 0..END_OF_DAY }
}
