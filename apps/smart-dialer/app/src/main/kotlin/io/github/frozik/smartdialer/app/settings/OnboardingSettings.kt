package io.github.frozik.smartdialer.app.settings

import io.github.frozik.smartdialer.feature.onboarding.application.OnboardingStore
import io.github.frozik.smartdialer.feature.onboarding.domain.OnboardingMemory
import io.github.frozik.smartdialer.feature.onboarding.domain.OnboardingStep
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val INTRO = "ui.onboarding.intro_seen"
private const val REFUSALS = "ui.onboarding.role_refusals"
private const val PUT_OFF = "ui.onboarding.put_off"
private const val LIMITED = "ui.onboarding.limited"

/** The first start's answers in `ui_settings`, one key each, written by this owner only. */
class OnboardingSettings(private val queries: () -> UiSettingsQueries) : OnboardingStore {
  override suspend fun load(): OnboardingMemory = withContext(Dispatchers.IO) {
    val stored = queries()
    fun read(key: String) = stored.valueOf(key).executeAsOneOrNull()
    OnboardingMemory(
      introSeen = read(INTRO).toBoolean(),
      roleRefusals = read(REFUSALS)?.toIntOrNull() ?: 0,
      putOff = read(PUT_OFF).orEmpty().split(',').mapNotNull { name -> OnboardingStep.entries.firstOrNull { it.name == name } }.toSet(),
      limited = read(LIMITED).toBoolean(),
    )
  }

  override suspend fun save(memory: OnboardingMemory) = withContext(Dispatchers.IO) {
    val stored = queries()
    stored.transaction {
      stored.put(INTRO, memory.introSeen.toString())
      stored.put(REFUSALS, memory.roleRefusals.toString())
      stored.put(PUT_OFF, memory.putOff.joinToString(",") { it.name })
      stored.put(LIMITED, memory.limited.toString())
    }
  }
}
