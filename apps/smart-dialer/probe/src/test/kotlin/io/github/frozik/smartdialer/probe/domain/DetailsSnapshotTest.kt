package io.github.frozik.smartdialer.probe.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class DetailsSnapshotTest {
  private val salt = ByteArray(32)
  private val ringing =
    CallReading(
      number = "+31612345678",
      numberPresentation = 1,
      callerName = null,
      callerNamePresentation = 1,
      assertedName = null,
      contactName = null,
      businessCall = null,
      numberVerification = 0,
      networkType = 13,
      sipInvite = null,
      extras = listOf(ExtraEntry("android.telecom.extra.CALL_NETWORK_TYPE", "value", null)),
    )

  @Test
  fun `a name arriving later shows as a change of the caller-name fields only`() {
    val before = DetailsSnapshot.of(ringing, salt)
    val after = DetailsSnapshot.of(ringing.copy(callerName = "Acme BV"), salt)
    assertEquals(listOf("cdn", "cdn.cls", "cdn.eqnum", "cdn.len", "cdn.num", "cdn.tag"), after.changedSince(before))
  }

  @Test
  fun `details changing in what the probe does not track change nothing`() {
    assertEquals(emptyList<String>(), DetailsSnapshot.of(ringing, salt).changedSince(DetailsSnapshot.of(ringing, salt)))
  }

  @Test
  fun `a name going away is a change too`() {
    val named = DetailsSnapshot.of(ringing.copy(callerName = "Acme BV"), salt)
    val cleared = DetailsSnapshot.of(ringing.copy(callerName = ""), salt)
    assertEquals(listOf("cdn", "cdn.cls", "cdn.eqnum", "cdn.len", "cdn.num", "cdn.tag"), cleared.changedSince(named))
    assertEquals("empty", cleared.fields["cdn"])
  }

  @Test
  fun `the SIP invite says only whether a display name rode in it`() {
    val quoted = "INVITE sip:x SIP/2.0\r\nFrom: \"Acme BV\" <sip:+31612345678@ims>;tag=1\r\n"
    assertEquals("present+display-name", DetailsSnapshot.of(ringing.copy(sipInvite = quoted), salt).fields["sipinvite"])
    assertEquals("present", DetailsSnapshot.of(ringing.copy(sipInvite = "From: <sip:+31612345678@ims>"), salt).fields["sipinvite"])
  }

  @Test
  fun `a maker's own extra shows with its type and length, Android's by key alone`() {
    val reading = ringing.copy(extras = ringing.extras + ExtraEntry("oplus.caller", "text", 14))
    assertEquals("android.telecom.extra.CALL_NETWORK_TYPE,oplus.caller:text:14", DetailsSnapshot.of(reading, salt).fields["extras"])
  }
}
