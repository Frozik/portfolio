package io.github.frozik.smartdialer.feature.onboarding.domain

/** A step of the first start, in the order they come. */
enum class OnboardingStep {
  /** What changes when Smart Dialer takes over from the phone's dialer. */
  INTRO,
  ROLE,

  /** The system's question about the dialer was turned down. */
  ROLE_REFUSED,
  BACKGROUND,
  FULL_SCREEN,
}

/** What the phone says now: whose the dialer role is, and what the system lets the dialer do. */
data class DeviceFacts(val roleHeld: Boolean, val batteryExempt: Boolean, val fullScreenAllowed: Boolean)

/** What the user did with the steps: seen, refused the role, or put off for good with «Not now». */
data class OnboardingMemory(val introSeen: Boolean = false, val roleRefusals: Int = 0, val putOff: Set<OnboardingStep> = emptySet(), val limited: Boolean = false)

/** After this many refusals the role step sends the user to the system's default apps instead of asking again. */
const val REFUSALS_BEFORE_SETTINGS = 2

/**
 * The step to show now, or none. A step done or put off is not shown again while its fact holds; a
 * lost role brings its steps back. The user who keeps the system's dialer («limited») is asked
 * nothing more: Smart Dialer then works only as far as it can without the role.
 */
fun nextStep(facts: DeviceFacts, memory: OnboardingMemory): OnboardingStep? = when {
  memory.limited && !facts.roleHeld -> null
  !facts.roleHeld && !memory.introSeen -> OnboardingStep.INTRO
  !facts.roleHeld -> if (memory.roleRefusals > 0) OnboardingStep.ROLE_REFUSED else OnboardingStep.ROLE
  !facts.batteryExempt && OnboardingStep.BACKGROUND !in memory.putOff -> OnboardingStep.BACKGROUND
  !facts.fullScreenAllowed && OnboardingStep.FULL_SCREEN !in memory.putOff -> OnboardingStep.FULL_SCREEN
  else -> null
}
