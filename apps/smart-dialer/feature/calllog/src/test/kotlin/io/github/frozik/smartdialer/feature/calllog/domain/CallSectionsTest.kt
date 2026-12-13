package io.github.frozik.smartdialer.feature.calllog.domain

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

class CallSectionsTest {
  private val zone = ZoneId.of("Europe/Amsterdam")
  private val today = LocalDate.of(2026, 12, 4)

  private fun call(id: Long, number: String?, day: LocalDate, hour: Int, kind: CallKind = CallKind.INCOMING) =
    CallLogEntry(id, number, name = null, kind, LocalDateTime.of(day, java.time.LocalTime.of(hour, 0)).atZone(zone).toInstant(), durationSeconds = 0, place = null)

  @Test
  fun `the log splits into today, yesterday and earlier, newest first`() {
    val sections =
      sectionsOf(listOf(call(1, "+31600000001", today.minusDays(3), 9), call(2, "+31600000002", today, 9), call(3, "+31600000003", today.minusDays(1), 9)), today, zone)
    assertEquals(listOf(Day.TODAY, Day.YESTERDAY, Day.EARLIER), sections.map { it.day })
  }

  @Test
  fun `calls in a row from one number on one day fold into one line with their count`() {
    val sections =
      sectionsOf(
        listOf(call(1, "+31600000001", today, 9), call(2, "+31600000001", today, 10, CallKind.MISSED), call(3, "+31600000002", today, 11), call(4, "+31600000001", today, 12)),
        today,
        zone,
      )
    assertEquals(listOf(listOf(4L), listOf(3L), listOf(2L, 1L)), sections.single().groups.map { group -> group.calls.map { it.id } })
    assertEquals(CallKind.MISSED, sections.single().groups.last().latest.kind)
  }

  @Test
  fun `calls from a hidden number never fold`() {
    val sections = sectionsOf(listOf(call(1, null, today, 9), call(2, null, today, 10)), today, zone)
    assertEquals(2, sections.single().groups.size)
  }
}
