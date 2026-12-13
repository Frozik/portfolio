package io.github.frozik.smartdialer.feature.screening.domain

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.ZoneOffset

class WeeklyScheduleTest {
  private val monday = LocalDate.of(2026, 12, 14)
  private val mondayStart = monday.atStartOfDay().toEpochSecond(ZoneOffset.UTC) / 60

  @Test
  fun `working hours bake one window a working day`() {
    val windows = WeeklySchedule(setOf(DayOfWeek.MONDAY, DayOfWeek.TUESDAY), fromMinute = 9 * 60, toMinute = 18 * 60).windows(monday, days = 7)

    assertEquals(listOf(mondayStart + 540 to mondayStart + 1080, mondayStart + 1440 + 540 to mondayStart + 1440 + 1080), windows)
  }

  @Test
  fun `a night span runs past midnight`() {
    val windows = WeeklySchedule(setOf(DayOfWeek.MONDAY), fromMinute = 22 * 60, toMinute = 7 * 60).windows(monday, days = 1)

    assertEquals(listOf(mondayStart + 1320 to mondayStart + 1440 + 420), windows)
  }

  @Test
  fun `the stored form reads back`() {
    val schedule = WeeklySchedule(setOf(DayOfWeek.FRIDAY, DayOfWeek.MONDAY), 60, 120)

    assertEquals(schedule, WeeklySchedule.parse(schedule.stored()))
  }
}
