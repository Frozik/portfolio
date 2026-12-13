package io.github.frozik.smartdialer.feature.screening.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class NameWaitTest {
  private val stranger =
    ScreenedCall(
      number = "+31850000001",
      nameKnown = false,
      nameHidden = false,
      hfpConnected = false,
      wiredHeadset = false,
      carMode = false,
      emergencyCallbackMode = false,
      secondCall = false,
      createdWallMs = 0,
    )

  @Test
  fun `the budget counts from now while the call is young`() {
    assertEquals(5_000 + 2_000, nameDeadline(nowElapsedMs = 5_000, nowWallMs = 100, createdWallMs = 0, budgetMs = 2_000))
  }

  @Test
  fun `a late start eats into the wait, never past the silence limit from the call's creation`() {
    assertEquals(5_000 + 1_800, nameDeadline(nowElapsedMs = 5_000, nowWallMs = 1_200, createdWallMs = 0, budgetMs = 2_000))
    assertEquals(5_000L, nameDeadline(nowElapsedMs = 5_000, nowWallMs = 4_000, createdWallMs = 0, budgetMs = 2_000))
  }

  @Test
  fun `a wall clock the network moved counts as no lag, or as a capped one`() {
    assertEquals(5_000 + 2_000, nameDeadline(nowElapsedMs = 5_000, nowWallMs = 0, createdWallMs = 60_000, budgetMs = 2_000))
    assertEquals(5_000L, nameDeadline(nowElapsedMs = 5_000, nowWallMs = 3_600_000, createdWallMs = 0, budgetMs = 2_000))
  }

  @Test
  fun `a stranger whose name may still come is worth the wait`() {
    assertTrue(mayWaitForName(stranger))
  }

  @Test
  fun `no wait when the name is there or will not come, something else rings, or someone would miss the ring`() {
    listOf(
      stranger.copy(nameKnown = true),
      stranger.copy(nameHidden = true),
      stranger.copy(hfpConnected = true),
      stranger.copy(wiredHeadset = true),
      stranger.copy(carMode = true),
      stranger.copy(emergencyCallbackMode = true),
      stranger.copy(secondCall = true),
    ).forEach { assertFalse(it.toString(), mayWaitForName(it)) }
  }
}
