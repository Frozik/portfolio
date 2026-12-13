package io.github.frozik.smartdialer.feature.call.infrastructure

import android.telecom.Call
import android.telecom.DisconnectCause
import io.github.frozik.smartdialer.feature.call.domain.CallEvent
import io.github.frozik.smartdialer.feature.call.domain.EndCause
import org.junit.Assert.assertEquals
import org.junit.Test

class TelecomTermsTest {
  @Test
  fun `only a call ringing now is screened, one handed over mid-conversation starts where it is`() {
    assertEquals(CallStart.INCOMING, startOf(Call.Details.DIRECTION_INCOMING, Call.STATE_RINGING))
    assertEquals(CallStart.INCOMING, startOf(Call.Details.DIRECTION_UNKNOWN, Call.STATE_SIMULATED_RINGING))
    assertEquals(CallStart.ONGOING, startOf(Call.Details.DIRECTION_UNKNOWN, Call.STATE_ACTIVE))
    assertEquals(CallStart.ONGOING, startOf(Call.Details.DIRECTION_INCOMING, Call.STATE_HOLDING))
    assertEquals(CallStart.OUTGOING, startOf(Call.Details.DIRECTION_OUTGOING, Call.STATE_SELECT_PHONE_ACCOUNT))
    assertEquals(CallStart.OUTGOING, startOf(Call.Details.DIRECTION_UNKNOWN, Call.STATE_DIALING))
  }

  @Test
  fun `Telecom's states become the session's events, a chosen SIM only out of the choice`() {
    val missed = { EndCause.MISSED }
    assertEquals(CallEvent.TelecomActive, eventOf(Call.STATE_RINGING, Call.STATE_ACTIVE, missed))
    assertEquals(CallEvent.TelecomHolding, eventOf(Call.STATE_ACTIVE, Call.STATE_HOLDING, missed))
    assertEquals(CallEvent.TelecomDisconnected(EndCause.MISSED), eventOf(Call.STATE_RINGING, Call.STATE_DISCONNECTED, missed))
    assertEquals(CallEvent.AccountSelected, eventOf(Call.STATE_SELECT_PHONE_ACCOUNT, Call.STATE_DIALING, missed))
    assertEquals(null, eventOf(Call.STATE_CONNECTING, Call.STATE_DIALING, missed))
    assertEquals(null, eventOf(null, Call.STATE_RINGING, missed))
  }

  @Test
  fun `a disconnect cause Telecom gives no meaning to is just another end`() {
    assertEquals(EndCause.REMOTE, endCauseOf(DisconnectCause.REMOTE))
    assertEquals(EndCause.ANSWERED_ELSEWHERE, endCauseOf(DisconnectCause.ANSWERED_ELSEWHERE))
    assertEquals(EndCause.OTHER, endCauseOf(DisconnectCause.RESTRICTED))
    assertEquals(EndCause.OTHER, endCauseOf(null))
  }
}
