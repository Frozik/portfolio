package io.github.frozik.smartdialer.skins.pixel.calllog

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.calllog.presentation.CallLogActions
import io.github.frozik.smartdialer.feature.calllog.presentation.CallLogSkin
import io.github.frozik.smartdialer.feature.calllog.presentation.CallLogState
import io.github.frozik.smartdialer.feature.calllog.presentation.HistoryActions
import io.github.frozik.smartdialer.feature.calllog.presentation.HistoryState
import io.github.frozik.smartdialer.feature.calllog.presentation.LogDay
import io.github.frozik.smartdialer.feature.calllog.presentation.LogFilter
import io.github.frozik.smartdialer.feature.calllog.presentation.LogRow
import io.github.frozik.smartdialer.feature.calllog.presentation.LoggedKind
import io.github.frozik.smartdialer.skins.pixel.LetterAvatar
import io.github.frozik.smartdialer.skins.pixel.R
import io.github.frozik.smartdialer.skins.pixel.formatted
import io.github.frozik.smartdialer.skins.pixel.groupShape

/**
 * Google Phone's Home: the filter chips, then the calls by day, each day a group of tonal cards
 * joined by thin gaps, the group's outer corners large. A tap opens a card on its actions.
 */
object PixelCallLog : CallLogSkin {
  @Composable
  override fun CallLog(state: CallLogState, actions: CallLogActions, modifier: Modifier, header: @Composable () -> Unit) {
    var opened by rememberSaveable { mutableStateOf<Long?>(null) }
    LazyColumn(modifier.fillMaxSize(), contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 12.dp, vertical = 8.dp)) {
      item { Chips(state.filter, actions) }
      item { header() }
      if (state.sections.isEmpty()) {
        item {
          Box(Modifier.fillMaxWidth().padding(vertical = 96.dp), contentAlignment = Alignment.Center) {
            Text(
              stringResource(
                if (state.filter ==
                  LogFilter.SPAM
                ) {
                  R.string.pixel_log_spam_empty
                } else {
                  R.string.pixel_log_empty
                },
              ),
              style = MaterialTheme.typography.titleMedium,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
          }
        }
      }
      state.sections.forEach { section ->
        item(key = "day-${section.day}") { DayHeader(section.day) }
        itemsIndexed(section.rows, key = { _, row -> row.id }) { index, row ->
          val shape = groupShape(index, section.rows.lastIndex)
          LogCard(row, open = opened == row.id, onToggle = { opened = if (opened == row.id) null else row.id }, actions, Modifier.padding(bottom = 2.dp).clip(shape))
        }
      }
    }
  }

  @Composable
  override fun History(state: HistoryState, actions: HistoryActions, modifier: Modifier) = PixelHistory(state, actions, modifier)
}

@Composable
private fun Chips(filter: LogFilter, actions: CallLogActions) {
  Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(vertical = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
    listOf(
      LogFilter.ALL to R.string.pixel_log_all,
      LogFilter.MISSED to R.string.pixel_log_missed,
      LogFilter.CONTACTS to R.string.pixel_log_contacts,
      LogFilter.NOT_SPAM to R.string.pixel_log_not_spam,
      LogFilter.SPAM to R.string.pixel_log_spam,
    ).forEach { (chip, label) ->
      FilterChip(
        selected = filter == chip,
        onClick = { actions.choose(chip) },
        label = { Text(stringResource(label)) },
        shape = RoundedCornerShape(12.dp),
        modifier = Modifier.testTag("log.filter.${chip.name.lowercase()}"),
      )
    }
  }
}

@Composable
private fun DayHeader(day: LogDay) {
  val label =
    when (day) {
      LogDay.TODAY -> R.string.pixel_log_today
      LogDay.YESTERDAY -> R.string.pixel_log_yesterday
      LogDay.EARLIER -> R.string.pixel_log_earlier
    }
  Text(
    stringResource(label),
    style = MaterialTheme.typography.titleMedium,
    color = MaterialTheme.colorScheme.primary,
    modifier = Modifier.padding(start = 12.dp, top = 20.dp, bottom = 12.dp),
  )
}
