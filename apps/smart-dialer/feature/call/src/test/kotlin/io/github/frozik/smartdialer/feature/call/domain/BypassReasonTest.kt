package io.github.frozik.smartdialer.feature.call.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class BypassReasonTest {
  private val ordinary =
    IncomingFacts(
      number = "+31850000001",
      nameKnown = false,
      nameHidden = false,
      hfpConnected = false,
      wiredHeadset = false,
      carMode = false,
      emergencyCallbackMode = false,
      networkEmergency = false,
      emergencyNumber = false,
      createdWallMs = 0,
    )

  @Test
  fun `an ordinary call is left to the filter`() {
    assertEquals(null, bypassFor(ordinary))
  }

  @Test
  fun `an emergency number, the callback mode and a network mark each ring past the filter`() {
    assertEquals(BypassReason.EMERGENCY_NUMBER, bypassFor(ordinary.copy(emergencyNumber = true)))
    assertEquals(BypassReason.CALLBACK_MODE, bypassFor(ordinary.copy(emergencyCallbackMode = true)))
    assertEquals(BypassReason.NETWORK_EMERGENCY, bypassFor(ordinary.copy(networkEmergency = true)))
  }

  @Test
  fun `the network's mark is the reason named when several hold`() {
    assertEquals(BypassReason.NETWORK_EMERGENCY, bypassFor(ordinary.copy(emergencyNumber = true, emergencyCallbackMode = true, networkEmergency = true)))
  }
}
