package io.github.frozik.smartdialer.feature.calllog.presentation

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

/** How a logged call went, as the screens show it. */
enum class LoggedKind {
  INCOMING,
  OUTGOING,
  MISSED,
  REJECTED,
  BLOCKED,
  VOICEMAIL,
}

enum class LogDay {
  TODAY,
  YESTERDAY,
  EARLIER,
}

enum class LogFilter {
  ALL,
  MISSED,
  CONTACTS,
  NOT_SPAM,
  SPAM,
}

/** One line of the log: the latest of [count] calls in a row; [time] already written for the phone's language; [contact] opens the caller's card. */
data class LogRow(
  val id: Long,
  val number: String?,
  val name: String?,
  val kind: LoggedKind,
  val count: Int,
  val time: String,
  val place: String?,
  val photo: String? = null,
  val contact: String? = null,
  /** Every call the line folds, for deleting them together. */
  val ids: List<Long> = listOf(id),
  val blocked: Boolean = false,
  val sim: String? = null,
  /** The filter's verdict on the call, and the group that gave it: shown before the place. */
  val filtered: LoggedFilter? = null,
)

/** The filter turned the call away, or let it come without a sound; [group] is the user's group's name. */
data class LoggedFilter(val rejected: Boolean, val group: String?)

data class LogSection(val day: LogDay, val rows: List<LogRow>)

data class CallLogState(val filter: LogFilter, val sections: List<LogSection>)

/** One call of a number's history: how it went, when, and how long it lasted ([duration] null for none). */
data class HistoryRow(val id: Long, val kind: LoggedKind, val time: String, val duration: String?)

data class HistoryState(
  val number: String,
  val name: String?,
  val place: String?,
  val rows: List<HistoryRow>,
  val photo: String? = null,
  val contact: String? = null,
  val blocked: Boolean = false,
)

/** What a line's menu does with its number. */
interface LogLineMenu {
  fun copy(number: String)

  /** The number on the keypad, to change before calling. */
  fun editBeforeCall(number: String)

  fun block(number: String)

  fun unblock(number: String)

  fun delete(row: LogRow)

  /** Puts the number into one of the filter's groups. */
  fun toGroup(number: String)
}

interface CallLogActions : LogLineMenu {
  fun choose(filter: LogFilter)

  fun call(number: String)

  fun message(number: String)

  fun history(number: String)

  fun openContact(contact: String)

  /** A new contact with the number, in the contacts app's editor. */
  fun addContact(number: String)

  fun searchWeb(number: String)
}

interface HistoryActions : LogLineMenu {
  fun call(number: String)

  fun message(number: String)

  fun openContact(contact: String)

  fun searchWeb(number: String)

  fun back()
}

/** How a skin draws the call log and a number's history. */
interface CallLogSkin {
  /** [header] goes under the filter chips and scrolls with the calls: the favourites. */
  @Composable
  fun CallLog(state: CallLogState, actions: CallLogActions, modifier: Modifier, header: @Composable () -> Unit)

  @Composable
  fun History(state: HistoryState, actions: HistoryActions, modifier: Modifier)
}
