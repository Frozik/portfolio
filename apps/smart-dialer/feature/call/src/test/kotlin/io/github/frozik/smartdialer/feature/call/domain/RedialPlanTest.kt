package io.github.frozik.smartdialer.feature.call.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class RedialPlanTest {
  @Test
  fun `a busy line is tried again after 5 s, then a minute, then 3 minutes, 10 times in all`() {
    assertEquals(listOf(5_000L, 60_000L, 60_000L, 60_000L, 180_000L, 180_000L, 180_000L, 180_000L, 180_000L, 180_000L, null), (0..10).map { nextTryInMs(Unanswered.BUSY, it) })
  }

  @Test
  fun `a call that ended for another reason is not tried again`() {
    assertEquals(null, nextTryInMs(Unanswered.OTHER, 0))
  }
}
