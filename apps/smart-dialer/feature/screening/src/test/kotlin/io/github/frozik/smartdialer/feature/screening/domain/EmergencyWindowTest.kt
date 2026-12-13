package io.github.frozik.smartdialer.feature.screening.domain

import org.junit.Assert.assertEquals
import org.junit.Test

private const val HOUR_MS = 3_600_000L

class EmergencyWindowTest {
  private val mark = PhoneMoment(wallMs = 1_000 * HOUR_MS, elapsedMs = 5 * HOUR_MS, bootCount = 7)
  private val filter = OtherScreener("Calls Filter", "io.github.frozik.callsfilter", launchable = true)

  private fun after(ms: Long, sameBoot: Boolean = true) = PhoneMoment(mark.wallMs + ms, if (sameBoot) mark.elapsedMs + ms else ms, if (sameBoot) 7 else 8)

  @Test
  fun `without a mark the window is closed`() {
    assertEquals(EmergencyWindow.Closed, windowAt(after(0), mark = null, carrierSec = 600))
  }

  @Test
  fun `an unread operator window lasts Android's two hours`() {
    assertEquals(EmergencyWindow.Open(HOUR_MS), windowAt(after(HOUR_MS), mark, carrierSec = null))
    assertEquals(EmergencyWindow.Closed, windowAt(after(2 * HOUR_MS), mark, carrierSec = null))
  }

  @Test
  fun `a negative operator window stays open until filtering is turned back on`() {
    assertEquals(EmergencyWindow.Open(remainingMs = null), windowAt(after(1_000 * HOUR_MS), mark, carrierSec = -1))
  }

  @Test
  fun `a wall clock moved back within the boot changes nothing`() {
    val moved = after(HOUR_MS).copy(wallMs = mark.wallMs - 10 * HOUR_MS)
    assertEquals(EmergencyWindow.Open(HOUR_MS), windowAt(moved, mark, carrierSec = null))
  }

  @Test
  fun `after a reboot the wall clock counts`() {
    assertEquals(EmergencyWindow.Open(HOUR_MS / 2), windowAt(after(HOUR_MS + HOUR_MS / 2, sameBoot = false), mark, carrierSec = null))
  }

  @Test
  fun `the card names the one app that may screen and opens it`() {
    val card = emergencyCardOf(EmergencyWindow.Open(HOUR_MS), mark, listOf(filter), hiddenForMarkWallMs = null)
    assertEquals(EmergencyCard(mark.wallMs, "Calls Filter", EmergencyCardAction.OpenApp(filter)), card)
  }

  @Test
  fun `several apps, or one without a screen, send to the system's choice, unnamed when several`() {
    val other = OtherScreener("Other", "org.example.other", launchable = true)
    assertEquals(EmergencyCard(mark.wallMs, null, EmergencyCardAction.ChooseApp), emergencyCardOf(EmergencyWindow.Open(HOUR_MS), mark, listOf(filter, other), null))
    assertEquals(EmergencyCardAction.ChooseApp, emergencyCardOf(EmergencyWindow.Open(HOUR_MS), mark, listOf(filter.copy(launchable = false)), null)?.action)
  }

  @Test
  fun `no card when nobody else screens, the window is closed, or it was hidden for this very call`() {
    assertEquals(null, emergencyCardOf(EmergencyWindow.Open(HOUR_MS), mark, emptyList(), null))
    assertEquals(null, emergencyCardOf(EmergencyWindow.Closed, mark, listOf(filter), null))
    assertEquals(null, emergencyCardOf(EmergencyWindow.Open(HOUR_MS), mark, listOf(filter), hiddenForMarkWallMs = mark.wallMs))
  }

  @Test
  fun `a new emergency call brings a hidden card back`() {
    val card = emergencyCardOf(EmergencyWindow.Open(HOUR_MS), mark, listOf(filter), hiddenForMarkWallMs = mark.wallMs - HOUR_MS)
    assertEquals(mark.wallMs, card?.markWallMs)
  }
}
