package io.github.frozik.smartdialer.feature.screening.domain

import java.time.DayOfWeek
import java.time.LocalDate
import java.time.ZoneOffset

private const val MINUTES_PER_DAY = 24 * 60
private const val SECONDS_PER_MINUTE = 60L

/** Days, start and end. */
private const val STORED_PARTS = 3

/**
 * When a group is in force: on these days, from [fromMinute] to [toMinute] of the day; a span that
 * ends before it starts runs past midnight into the next day.
 */
data class WeeklySchedule(val days: Set<DayOfWeek>, val fromMinute: Int, val toMinute: Int) {
  init {
    require(fromMinute in 0 until MINUTES_PER_DAY && toMinute in 0..MINUTES_PER_DAY) { "a minute of the day" }
  }

  /**
   * The schedule as the ruleset carries it: half-open windows in floating minutes — local wall time
   * counted from 1970, no zone — for [days] days from [start].
   */
  fun windows(start: LocalDate, days: Int): List<Pair<Long, Long>> = (0 until days).map { start.plusDays(it.toLong()) }.filter { it.dayOfWeek in this.days }.map { day ->
    val dayStart = day.atStartOfDay().toEpochSecond(ZoneOffset.UTC) / SECONDS_PER_MINUTE
    val end = if (toMinute > fromMinute) toMinute else toMinute + MINUTES_PER_DAY
    dayStart + fromMinute to dayStart + end
  }

  /** `1,2,3,4,5|540|1080`: how it is kept beside the ruleset, to bake it again. */
  fun stored(): String = "${days.sortedBy { it.value }.joinToString(",") { it.value.toString() }}|$fromMinute|$toMinute"

  companion object {
    fun parse(stored: String): WeeklySchedule? {
      val (days, from, to) = stored.split("|").takeIf { it.size == STORED_PARTS } ?: return null
      val weekDays = days.split(",").mapNotNull { it.toIntOrNull()?.let(DayOfWeek::of) }.toSet()
      return runCatching { WeeklySchedule(weekDays, from.toInt(), to.toInt()) }.getOrNull()?.takeIf { weekDays.isNotEmpty() }
    }
  }
}
