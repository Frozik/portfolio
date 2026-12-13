package io.github.frozik.smartdialer.feature.calllog.presentation

import android.icu.text.MeasureFormat
import android.icu.util.Measure
import android.icu.util.MeasureUnit
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale

/** Within this many days back a call is named by its weekday; older ones by their date. */
private const val WEEKDAY_SPAN = 6L
private const val SECONDS_IN_MINUTE = 60L

/** When a call was, as Google's dialer writes it: the time today, the weekday and time this week, the date before. */
fun timeOf(at: Instant, today: LocalDate, zone: ZoneId, locale: Locale): String {
  val moment = at.atZone(zone)
  val day = moment.toLocalDate()
  val time = DateTimeFormatter.ofLocalizedTime(FormatStyle.SHORT).withLocale(locale).format(moment)
  return when {
    day == today -> time
    day.isAfter(today.minusDays(WEEKDAY_SPAN)) -> "${DateTimeFormatter.ofPattern("EEE", locale).format(moment).replaceFirstChar { it.titlecase(locale) }} $time"
    else -> DateTimeFormatter.ofPattern("d MMM", locale).format(moment)
  }
}

/** How long a call lasted, in the phone's language: «2 min 56 s»; null for one never connected. */
fun durationOf(seconds: Long, locale: Locale): String? {
  if (seconds <= 0) return null
  val format = MeasureFormat.getInstance(locale, MeasureFormat.FormatWidth.SHORT)
  val minutes = seconds / SECONDS_IN_MINUTE
  val rest = seconds % SECONDS_IN_MINUTE
  return when {
    minutes == 0L -> format.formatMeasures(Measure(rest, MeasureUnit.SECOND))
    rest == 0L -> format.formatMeasures(Measure(minutes, MeasureUnit.MINUTE))
    else -> format.formatMeasures(Measure(minutes, MeasureUnit.MINUTE), Measure(rest, MeasureUnit.SECOND))
  }
}
