package io.github.frozik.smartdialer.feature.call.presentation

import io.github.frozik.smartdialer.feature.call.application.AudioRoute
import io.github.frozik.smartdialer.feature.call.application.AudioView
import io.github.frozik.smartdialer.feature.call.application.CallDetails
import io.github.frozik.smartdialer.feature.call.application.CallView
import io.github.frozik.smartdialer.feature.call.application.Conference
import io.github.frozik.smartdialer.feature.call.domain.EndCause
import io.github.frozik.smartdialer.feature.call.domain.RingSound
import io.github.frozik.smartdialer.feature.call.domain.SessionPhase
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CallScreenOfTest {
  private val replies = listOf("Can't talk now")

  private fun screen(vararg calls: CallView, audio: AudioView = AudioView()) = callScreenOf(calls.toList(), audio, emptyMap(), FrontChoices(replies = replies))

  @Test
  fun `a ringing call takes the screen over the one being talked on, which waits behind it`() {
    val state = screen(CallView("talking", SessionPhase.Active, "+31600000001"), CallView("ringing", SessionPhase.Ringing(RingSound.CALL_WAITING), "+31600000002"))
    assertEquals("ringing", state.call?.id)
    assertEquals(CallStage.INCOMING, state.call?.stage)
    assertEquals(listOf("talking"), state.others.map { it.id })
    assertEquals(replies, state.replies)
  }

  @Test
  fun `a call the filter still checks or turns away is not shown at all`() {
    assertNull(screen(CallView("checking", SessionPhase.Deciding, "+31600000003")).call)
    assertNull(screen(CallView("rejected", SessionPhase.Rejecting(null), "+31600000004")).call)
  }

  @Test
  fun `a call talked on offers no replies, and the speaker shows as on only when the sound goes there`() {
    val state = screen(CallView("talking", SessionPhase.Active, "+31600000005"), audio = AudioView(muted = true, route = AudioRoute.SPEAKER))
    assertEquals(emptyList<String>(), state.replies)
    assertEquals(ShownSound(muted = true, route = ShownRoute.SPEAKER), state.sound)
    assertEquals(true, state.sound.speaker)
  }

  @Test
  fun `a conference shows as one call, its members not apart`() {
    val conference = CallView("bridge", SessionPhase.Active, null, CallDetails(null, nameKnown = false, conference = Conference.HOST))
    val member = CallView("anna", SessionPhase.Active, "+31600000006", CallDetails("+31600000006", nameKnown = false, conference = Conference.MEMBER))
    val state = screen(member, conference)
    assertEquals("bridge", state.call?.id)
    assertEquals(true, state.call?.conference)
    assertEquals(emptyList<ShownCall>(), state.others)
  }

  @Test
  fun `a call just ended stays on the screen as ended`() {
    assertEquals(CallStage.ENDED, screen(CallView("ended", SessionPhase.Disconnected(EndCause.REMOTE), null)).call?.stage)
  }
}
