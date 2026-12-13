package io.github.frozik.smartdialer.feature.call.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class CallRegistryTest {
  @Test
  fun `a call's later phase replaces its earlier one, and a removed call is gone`() {
    val registry = CallRegistry()
    registry.put(TrackedCall("a", CallPhase.RINGING, numberShown = true))
    registry.put(TrackedCall("b", CallPhase.DIALING, numberShown = true))
    registry.put(TrackedCall("a", CallPhase.ACTIVE, numberShown = true))
    registry.remove("b")
    assertEquals(listOf(TrackedCall("a", CallPhase.ACTIVE, numberShown = true)), registry.calls.value)
  }
}
