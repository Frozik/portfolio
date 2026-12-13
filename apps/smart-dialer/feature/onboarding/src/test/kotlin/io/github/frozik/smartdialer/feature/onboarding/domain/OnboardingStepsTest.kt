package io.github.frozik.smartdialer.feature.onboarding.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class OnboardingStepsTest {
  private val fresh = DeviceFacts(roleHeld = false, batteryExempt = false, fullScreenAllowed = true)

  @Test
  fun `a fresh install tells what changes, then asks for the role`() {
    assertEquals(OnboardingStep.INTRO, nextStep(fresh, OnboardingMemory()))
    assertEquals(OnboardingStep.ROLE, nextStep(fresh, OnboardingMemory(introSeen = true)))
  }

  @Test
  fun `a refused role shows the refusal, and the steps after the role wait for it`() {
    assertEquals(OnboardingStep.ROLE_REFUSED, nextStep(fresh, OnboardingMemory(introSeen = true, roleRefusals = 1)))
  }

  @Test
  fun `with the role, the background and the full screen are asked once each, never again once put off`() {
    val held = fresh.copy(roleHeld = true, fullScreenAllowed = false)
    assertEquals(OnboardingStep.BACKGROUND, nextStep(held, OnboardingMemory()))
    assertEquals(OnboardingStep.FULL_SCREEN, nextStep(held, OnboardingMemory(putOff = setOf(OnboardingStep.BACKGROUND))))
    assertNull(nextStep(held, OnboardingMemory(putOff = setOf(OnboardingStep.BACKGROUND, OnboardingStep.FULL_SCREEN))))
  }

  @Test
  fun `keeping the system's dialer asks nothing more, until the role is given`() {
    assertNull(nextStep(fresh, OnboardingMemory(introSeen = true, limited = true)))
    assertEquals(OnboardingStep.BACKGROUND, nextStep(fresh.copy(roleHeld = true), OnboardingMemory(limited = true)))
  }

  @Test
  fun `a role given through adb skips the introduction`() {
    assertNull(nextStep(DeviceFacts(roleHeld = true, batteryExempt = true, fullScreenAllowed = true), OnboardingMemory()))
  }
}
