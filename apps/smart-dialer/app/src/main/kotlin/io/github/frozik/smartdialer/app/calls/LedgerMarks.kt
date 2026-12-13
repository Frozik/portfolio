package io.github.frozik.smartdialer.app.calls

import io.github.frozik.smartdialer.feature.calllog.application.FilterMarks
import io.github.frozik.smartdialer.feature.calllog.domain.FilterMark
import io.github.frozik.smartdialer.feature.calllog.domain.MarkVerdict
import io.github.frozik.smartdialer.feature.screening.application.FilterBook
import io.github.frozik.smartdialer.feature.screening.application.RecentDecisions
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Enough of the journal for every row the log shows, which reads its newest 500 calls. */
private const val LEDGER_ROWS = 1_000

/**
 * The filter's journal read as the call log's marks — the two features meet only here. A row is
 * matched by its call's creation time, which the journal and the log both keep; only a call the
 * filter turned away or kept quiet gets a mark, and only a group the user named gets its name.
 */
class LedgerMarks(private val decisions: RecentDecisions, private val book: FilterBook) : FilterMarks {
  override suspend fun marks(times: Collection<Long>): Map<Long, FilterMark> = withContext(Dispatchers.IO) {
    val wanted = times.toHashSet()
    val names = book.groups().orEmpty().filter { it.custom && it.name.isNotBlank() }.associate { it.id to it.name }
    decisions.latest(LEDGER_ROWS)
      .filter { it.atMs in wanted && it.verdict != PASS }
      .associate { it.atMs to FilterMark(if (it.verdict == REJECT) MarkVerdict.REJECTED else MarkVerdict.SILENT, names[it.groupId]) }
  }

  private companion object {
    const val PASS = "PASS"
    const val REJECT = "REJECT"
  }
}
