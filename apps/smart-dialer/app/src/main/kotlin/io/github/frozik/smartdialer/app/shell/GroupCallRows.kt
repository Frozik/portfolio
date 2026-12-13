package io.github.frozik.smartdialer.app.shell

import android.text.format.DateUtils
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.app.R
import io.github.frozik.smartdialer.feature.calllog.domain.CallKind
import io.github.frozik.smartdialer.feature.calllog.domain.CallLogEntry
import io.github.frozik.smartdialer.feature.calllog.domain.MarkVerdict

/** One call of a group: who, how it went — the filter's verdict when the dialer judged it — and when. */
@Composable
internal fun GroupCallRow(call: CallLogEntry) {
  val context = LocalContext.current
  val went =
    when (call.mark?.verdict) {
      MarkVerdict.REJECTED -> R.string.filter_verdict_rejected
      MarkVerdict.SILENT -> R.string.filter_verdict_silent
      null -> wentOf(call.kind)
    }
  val time = DateUtils.formatDateTime(context, call.at.toEpochMilli(), DateUtils.FORMAT_SHOW_DATE or DateUtils.FORMAT_SHOW_TIME or DateUtils.FORMAT_ABBREV_MONTH)
  Column(Modifier.fillMaxWidth().testTag("filter.group.call").padding(horizontal = 24.dp, vertical = 12.dp)) {
    Text(call.name ?: call.number ?: stringResource(R.string.filter_hidden_number), style = MaterialTheme.typography.bodyLarge)
    Text(
      listOfNotNull(stringResource(went), call.number.takeIf { call.name != null }, time).joinToString(" · "),
      style = MaterialTheme.typography.bodyMedium,
      color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
  }
}

private fun wentOf(kind: CallKind) = when (kind) {
  CallKind.MISSED -> R.string.filter_call_missed
  CallKind.REJECTED -> R.string.filter_verdict_rejected
  CallKind.BLOCKED -> R.string.filter_call_blocked
  CallKind.VOICEMAIL -> R.string.filter_call_voicemail
  CallKind.INCOMING, CallKind.OUTGOING -> R.string.filter_call_answered
}
