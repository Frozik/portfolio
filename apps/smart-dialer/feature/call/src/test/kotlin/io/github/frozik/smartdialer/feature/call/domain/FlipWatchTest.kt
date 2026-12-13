package io.github.frozik.smartdialer.feature.call.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class FlipWatchTest {
  @Test
  fun `turning the phone from face up to face down is one flip`() {
    val watch = FlipWatch()

    assertEquals(listOf(false, false, true, false), listOf(9.8f, 0f, -9.8f, -9.8f).map(watch::flipped))
  }

  @Test
  fun `a phone lying face down from the start never flips`() {
    val watch = FlipWatch()

    assertEquals(listOf(false, false), listOf(-9.8f, -9.6f).map(watch::flipped))
  }
}
