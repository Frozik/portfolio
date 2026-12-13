package io.github.frozik.smartdialer.feature.onboarding.application

import io.github.frozik.smartdialer.feature.onboarding.domain.DeviceFacts
import io.github.frozik.smartdialer.feature.onboarding.domain.OnboardingMemory
import io.github.frozik.smartdialer.feature.onboarding.domain.OnboardingStep
import io.github.frozik.smartdialer.feature.onboarding.domain.nextStep
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

/** What the system says now about the dialer: cheap calls, read again whenever the user comes back. */
fun interface DeviceFactsSource {
  fun read(): DeviceFacts
}

/** Where the user's answers to the steps are kept: the interface's settings. */
interface OnboardingStore {
  suspend fun load(): OnboardingMemory

  suspend fun save(memory: OnboardingMemory)
}

/** The first start's progress: the step to show now, if any, after the facts and the user's answers. */
sealed interface OnboardingState {
  data object Reading : OnboardingState

  /** [dialer]: the app holds the dialer role; without it, past the steps, it only filters. */
  data class Showing(val step: OnboardingStep?, val refusals: Int, val dialer: Boolean = true) : OnboardingState
}

class OnboardingModel(private val facts: DeviceFactsSource, private val store: OnboardingStore, private val scope: CoroutineScope) {
  private val current = MutableStateFlow<OnboardingState>(OnboardingState.Reading)
  val state: StateFlow<OnboardingState> = current.asStateFlow()
  private var memory = OnboardingMemory()

  /** Reads the facts again: after a system screen returns, and each time the app comes to the front. */
  fun refresh() {
    scope.launch {
      memory = store.load()
      show()
    }
  }

  fun introSeen() = remember(memory.copy(introSeen = true))

  fun roleAnswered(granted: Boolean) = remember(if (granted) memory.copy(roleRefusals = 0, limited = false) else memory.copy(roleRefusals = memory.roleRefusals + 1))

  fun putOff(step: OnboardingStep) = remember(memory.copy(putOff = memory.putOff + step))

  /** The user keeps the phone's own dialer: Smart Dialer stops asking. */
  fun keepSystemDialer() = remember(memory.copy(introSeen = true, limited = true))

  private fun remember(next: OnboardingMemory) {
    memory = next
    show()
    scope.launch { store.save(next) }
  }

  private fun show() {
    val now = facts.read()
    current.value = OnboardingState.Showing(nextStep(now, memory), memory.roleRefusals, now.roleHeld)
  }
}
