package io.github.frozik.smartdialer.feature.calllog.presentation

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import java.util.Locale

class LogTimesTest {
  private val zone = ZoneId.of("Europe/Amsterdam")
  private val today = LocalDate.of(2026, 12, 4)

  private fun at(day: LocalDate) = LocalDateTime.of(day, LocalTime.of(17, 33)).atZone(zone).toInstant()

  @Test
  fun `today a call is named by its time, this week by its weekday too, before that by its date`() {
    assertEquals("17:33", timeOf(at(today), today, zone, Locale.forLanguageTag("ru")))
    assertEquals("Чт 17:33", timeOf(at(today.minusDays(1)), today, zone, Locale.forLanguageTag("ru")))
    assertEquals("20 Nov", timeOf(at(today.minusDays(14)), today, zone, Locale.UK))
  }
}
