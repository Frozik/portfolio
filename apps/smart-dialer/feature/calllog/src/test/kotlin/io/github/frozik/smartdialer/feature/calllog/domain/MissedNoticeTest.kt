package io.github.frozik.smartdialer.feature.calllog.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.Instant

class MissedNoticeTest {
  private fun missed(id: Long, number: String?, name: String? = null) = CallLogEntry(id, number, name, CallKind.MISSED, Instant.ofEpochSecond(id), 0, null)

  @Test
  fun `nothing unseen, no notification`() {
    assertNull(missedNoticeOf(emptyList()))
  }

  @Test
  fun `one caller's calls name the caller with the count`() {
    assertEquals(MissedNotice.One("+31600000001", "Anna", 2), missedNoticeOf(listOf(missed(1, "+31600000001"), missed(2, "+31600000001", "Anna"))))
  }

  @Test
  fun `calls from several callers are counted together`() {
    assertEquals(MissedNotice.Several(2), missedNoticeOf(listOf(missed(1, "+31600000001"), missed(2, "+31600000002"))))
  }

  @Test
  fun `Telecom's count names the one caller by number, counts several, and none is nothing`() {
    assertEquals(MissedNotice.One("+31600000001", name = null, count = 1), missedNoticeOf(TelecomCount(1, "+31600000001")))
    assertEquals(MissedNotice.Several(2), missedNoticeOf(TelecomCount(2, number = null)))
    assertEquals(null, missedNoticeOf(TelecomCount(0, number = null)))
  }
}
