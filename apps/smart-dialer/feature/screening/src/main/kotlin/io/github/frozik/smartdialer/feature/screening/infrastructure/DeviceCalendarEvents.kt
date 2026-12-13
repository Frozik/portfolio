package io.github.frozik.smartdialer.feature.screening.infrastructure

import android.content.ContentResolver
import android.database.Cursor
import android.provider.CalendarContract
import android.util.Log
import io.github.frozik.callfilter.domain.CalendarRule
import io.github.frozik.callfilter.domain.CalendarSource
import io.github.frozik.smartdialer.feature.screening.application.LiveCalendar
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZoneOffset

private const val LOG_TAG = "SmartDialerScreening"
private const val SECONDS_PER_MINUTE = 60L
private const val MILLISECONDS_PER_MINUTE = 60_000L

/**
 * A device calendar read at the moment of the call, as Calls Filter reads it: the provider is the
 * phone's own database, so this works offline. `null` when it cannot be read — no permission, the
 * calendar gone, the phone not unlocked yet — and the events baked into the ruleset decide instead.
 */
class DeviceCalendarEvents(private val resolver: ContentResolver) : LiveCalendar {
  override fun inEvent(rule: CalendarRule, minute: Long): Boolean? {
    val source = rule.source as? CalendarSource.Device ?: return null
    val epochMs = LocalDateTime.ofEpochSecond(minute * SECONDS_PER_MINUTE, 0, ZoneOffset.UTC).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
    return try {
      val calendarId = calendarId(source) ?: return null
      val from = epochMs - rule.filter.minutesAfter * MILLISECONDS_PER_MINUTE
      val to = epochMs + rule.filter.minutesBefore * MILLISECONDS_PER_MINUTE + 1
      val columns = arrayOf(CalendarContract.Instances.CALENDAR_ID, CalendarContract.Instances.SELF_ATTENDEE_STATUS, CalendarContract.Instances.ALL_DAY)
      CalendarContract.Instances.query(resolver, columns, from, to)?.use { cursor ->
        generateSequence { cursor.takeIf { it.moveToNext() } }.any { counts(it, calendarId, rule) }
      }
    } catch (refused: SecurityException) {
      null.also { Log.i(LOG_TAG, "the calendars are closed to the dialer", refused) }
    }
  }

  private fun counts(event: Cursor, calendarId: Long, rule: CalendarRule): Boolean = event.getLong(0) == calendarId &&
    (!rule.filter.skipDeclined || event.getInt(1) != CalendarContract.Attendees.ATTENDEE_STATUS_DECLINED) &&
    (rule.filter.includeAllDay || event.getInt(2) == 0)

  private fun calendarId(source: CalendarSource.Device): Long? = resolver.query(
    CalendarContract.Calendars.CONTENT_URI,
    arrayOf(CalendarContract.Calendars._ID),
    "${CalendarContract.Calendars.ACCOUNT_TYPE} = ? AND ${CalendarContract.Calendars.ACCOUNT_NAME} = ? AND ${CalendarContract.Calendars.CALENDAR_DISPLAY_NAME} = ?",
    arrayOf(source.accountType, source.accountName, source.calendarName),
    null,
  )?.use { cursor -> if (cursor.moveToFirst()) cursor.getLong(0) else null }
}
