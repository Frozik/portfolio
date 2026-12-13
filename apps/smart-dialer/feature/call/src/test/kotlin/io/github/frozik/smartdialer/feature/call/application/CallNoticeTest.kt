package io.github.frozik.smartdialer.feature.call.application

import io.github.frozik.smartdialer.feature.call.domain.EndCause
import io.github.frozik.smartdialer.feature.call.domain.RingSound
import io.github.frozik.smartdialer.feature.call.domain.SessionPhase
import org.junit.Assert.assertEquals
import org.junit.Test

private const val NUMBER = "+31850000001"

class CallNoticeTest {
  private fun call(id: String, phase: SessionPhase) = CallView(id, phase, NUMBER)

  @Test
  fun `a call the filter still checks shows nothing`() {
    assertEquals(null, noticeOf(listOf(call("a", SessionPhase.Deciding))))
  }

  @Test
  fun `a ringing call takes the screen, and in the mode that mutes calls the notification rings itself`() {
    assertEquals(CallNotice.Incoming("a", NUMBER, IncomingStyle.RINGING), noticeOf(listOf(call("a", SessionPhase.Ringing(RingSound.VIBRATE)))))
    assertEquals(CallNotice.Incoming("a", NUMBER, IncomingStyle.MODE_C), noticeOf(listOf(call("a", SessionPhase.Ringing(RingSound.MODE_C)))))
  }

  @Test
  fun `a silent call is a heads-up, or a quiet line when Do Not Disturb holds it back`() {
    assertEquals(IncomingStyle.SILENT, (noticeOf(listOf(call("a", SessionPhase.Silent(suppressedByDnd = false)))) as CallNotice.Incoming).style)
    assertEquals(IncomingStyle.SUPPRESSED, (noticeOf(listOf(call("a", SessionPhase.Silent(suppressedByDnd = true)))) as CallNotice.Incoming).style)
  }

  @Test
  fun `a second call ringing wins over the call being talked on`() {
    val calls = listOf(call("a", SessionPhase.Active), call("b", SessionPhase.Ringing(RingSound.SOUND)))
    assertEquals("b", noticeOf(calls)?.callId)
  }

  @Test
  fun `a held call stays in the notification, an ended one leaves it`() {
    assertEquals(CallNotice.Ongoing("a", NUMBER, held = true), noticeOf(listOf(call("a", SessionPhase.Held))))
    assertEquals(null, noticeOf(listOf(call("a", SessionPhase.Disconnected(EndCause.REMOTE)))))
  }
}
