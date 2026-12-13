package io.github.frozik.smartdialer.feature.calllog.application

import io.github.frozik.smartdialer.feature.calllog.domain.CallKind
import io.github.frozik.smartdialer.feature.calllog.domain.CallLogEntry
import io.github.frozik.smartdialer.feature.calllog.domain.CallSection
import io.github.frozik.smartdialer.feature.calllog.domain.FilterMark
import io.github.frozik.smartdialer.feature.calllog.domain.sectionsOf
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.Clock
import java.time.LocalDate

/** The phone's call log, newest first, read anew whenever it changes. */
fun interface CallLogSource {
  fun entries(): Flow<List<CallLogEntry>>
}

/** The filter's marks of the calls made at these moments (`CallLog.DATE`), read from its journal. */
fun interface FilterMarks {
  suspend fun marks(times: Collection<Long>): Map<Long, FilterMark>
}

/** Hands a number to Telecom to call. */
fun interface PlaceCall {
  fun place(number: String)
}

/** Which calls the log shows. Until the filter lives in the dialer there is no spam: «Not spam» shows all, «Spam» none. */
enum class CallFilter {
  ALL,
  MISSED,
  CONTACTS,
  NOT_SPAM,
  SPAM,
}

/** What the dialer changes in the phone's log and block list. */
interface CallLogEditor {
  suspend fun delete(ids: List<Long>)

  /** Every row of the phone's log. */
  suspend fun clear()

  suspend fun block(number: String)

  suspend fun unblock(number: String)
}

fun CallFilter.shows(call: CallLogEntry): Boolean = when (this) {
  CallFilter.ALL, CallFilter.NOT_SPAM -> true
  CallFilter.MISSED -> call.kind == CallKind.MISSED
  CallFilter.CONTACTS -> call.contactUri != null
  CallFilter.SPAM -> false
}

/** The call log's sections under the chosen filter; the day boundaries are the phone's time zone's. */
class CallLogModel(
  source: CallLogSource,
  private val editor: CallLogEditor,
  private val placer: PlaceCall,
  private val clock: Clock,
  private val scope: CoroutineScope,
  marks: FilterMarks = FilterMarks { emptyMap() },
) {
  private val entries =
    source.entries().map { all ->
      val found = marks.marks(all.map { it.at.toEpochMilli() })
      if (found.isEmpty()) all else all.map { entry -> found[entry.at.toEpochMilli()]?.let { entry.copy(mark = it) } ?: entry }
    }.stateIn(scope, SharingStarted.WhileSubscribed(STOP_AFTER_MS), emptyList())
  private val chosen = MutableStateFlow(CallFilter.ALL)
  val filter: StateFlow<CallFilter> = chosen

  val sections: Flow<List<CallSection>> =
    combine(entries, chosen) { all, filter ->
      val shown = all.filter(filter::shows)
      sectionsOf(shown, LocalDate.now(clock), clock.zone)
    }

  /** Every call with this number, newest first: the number's history. */
  fun historyOf(number: String): Flow<List<CallLogEntry>> = entries.map { all -> all.filter { it.number == number }.sortedByDescending { it.at } }

  fun choose(filter: CallFilter) {
    chosen.value = filter
  }

  fun call(number: String) = placer.place(number)

  fun delete(ids: List<Long>) {
    scope.launch { editor.delete(ids) }
  }

  fun clear() {
    scope.launch { editor.clear() }
  }

  fun block(number: String) {
    scope.launch { editor.block(number) }
  }

  fun unblock(number: String) {
    scope.launch { editor.unblock(number) }
  }

  private companion object {
    /** The log stays read for a moment after its screen leaves, so a tab switch does not read it twice. */
    const val STOP_AFTER_MS = 5_000L
  }
}
