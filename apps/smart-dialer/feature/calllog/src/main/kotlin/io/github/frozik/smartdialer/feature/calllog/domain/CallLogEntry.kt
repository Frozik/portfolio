package io.github.frozik.smartdialer.feature.calllog.domain

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

/** How a logged call went, as the call log tells it. */
enum class CallKind {
  INCOMING,
  OUTGOING,
  MISSED,
  REJECTED,
  BLOCKED,
  VOICEMAIL,
}

/** One row of the phone's call log; [number] is null when the caller hid it. */
data class CallLogEntry(
  val id: Long,
  val number: String?,
  val name: String?,
  val kind: CallKind,
  val at: Instant,
  val durationSeconds: Long,
  /** The kind of the contact's number («Mobile»), or where the number is from when it is no contact's. */
  val place: String?,
  /** The contact the number is in, for its card; null for a stranger. */
  val contactUri: String? = null,
  val photo: String? = null,
  /** The number is in the phone's block list now. */
  val blocked: Boolean = false,
  /** The SIM the call went through, named only when the phone has more than one. */
  val sim: String? = null,
  /** What the call filter did with the call, when it turned it away or kept it quiet. */
  val mark: FilterMark? = null,
)

/** How the filter dealt with a call it did not let ring. */
enum class MarkVerdict {
  REJECTED,
  SILENT,
}

/** The filter's word on a call: its verdict, and the group's name when it is one the user named. */
data class FilterMark(val verdict: MarkVerdict, val group: String?)

/** The day a call falls in, as the log's headers name it. */
enum class Day {
  TODAY,
  YESTERDAY,
  EARLIER,
}

/** Calls in a row from the same number on the same day, shown as one line with their count; [calls] newest first. */
data class CallGroup(val calls: List<CallLogEntry>) {
  val latest get() = calls.first()
  val count get() = calls.size
}

data class CallSection(val day: Day, val groups: List<CallGroup>)

fun dayOf(at: Instant, today: LocalDate, zone: ZoneId): Day = when (at.atZone(zone).toLocalDate()) {
  today -> Day.TODAY
  today.minusDays(1) -> Day.YESTERDAY
  else -> Day.EARLIER
}

/**
 * The log as Google's dialer shows it: newest first, split into today, yesterday and earlier, and
 * calls from one number in a row within a day folded into one line. A hidden number never folds.
 */
fun sectionsOf(entries: List<CallLogEntry>, today: LocalDate, zone: ZoneId): List<CallSection> = entries
  .sortedByDescending { it.at }
  .groupBy { dayOf(it.at, today, zone) }
  .map { (day, calls) -> CallSection(day, folded(calls, zone)) }

private fun folded(calls: List<CallLogEntry>, zone: ZoneId): List<CallGroup> = calls.fold(emptyList()) { groups, call ->
  val last = groups.lastOrNull()?.calls?.last()
  val joins =
    last != null && call.number != null && last.number == call.number && last.sim == call.sim &&
      last.at.atZone(zone).toLocalDate() == call.at.atZone(zone).toLocalDate()
  if (joins) groups.dropLast(1) + CallGroup(groups.last().calls + call) else groups + CallGroup(listOf(call))
}
