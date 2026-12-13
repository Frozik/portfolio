package io.github.frozik.smartdialer.feature.screening.application

import io.github.frozik.smartdialer.feature.screening.domain.DEFAULT_WINDOW_SEC
import io.github.frozik.smartdialer.feature.screening.domain.EmergencyCard
import io.github.frozik.smartdialer.feature.screening.domain.OtherScreener
import io.github.frozik.smartdialer.feature.screening.domain.PhoneMoment
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.cancelChildren
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.advanceTimeBy
import kotlinx.coroutines.test.runCurrent
import org.junit.Assert.assertEquals
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class EmergencyCardModelTest {
  private val scope = TestScope()
  private val marks = MutableStateFlow<PhoneMoment?>(null)
  private var stored: Long? = null
  private val facts =
    object : EmergencyFacts {
      override fun marks() = marks

      override fun now() = PhoneMoment(wallMs = scope.testScheduler.currentTime, elapsedMs = scope.testScheduler.currentTime, bootCount = 1)

      override suspend fun carrierSeconds(): Int? = null

      override suspend fun otherScreeners() = listOf(OtherScreener("Calls Filter", "io.github.frozik.callsfilter", launchable = true))
    }
  private val dismissals =
    object : CardDismissals {
      override suspend fun hiddenFor() = stored

      override suspend fun hide(markWallMs: Long) {
        stored = markWallMs
      }
    }
  private val model = EmergencyCardModel(facts, dismissals, scope)
  private val cards = mutableListOf<EmergencyCard?>()

  private fun watch() {
    scope.launch { model.card.collect(cards::add) }
    scope.runCurrent()
  }

  private fun emergencyCall() {
    val now = facts.now()
    marks.value = now
    scope.runCurrent()
  }

  @Test
  fun `an emergency call shows the card until the window closes`() {
    watch()
    emergencyCall()
    assertEquals("Calls Filter", cards.last()?.appName)

    scope.advanceTimeBy(DEFAULT_WINDOW_SEC * 1_000L + 1)
    assertEquals(null, cards.last())
    scope.coroutineContext.cancelChildren()
  }

  @Test
  fun `a hidden card stays hidden for that call, and is remembered`() {
    watch()
    emergencyCall()
    model.hide(checkNotNull(cards.last()))
    scope.runCurrent()

    assertEquals(null, cards.last())
    assertEquals(marks.value?.wallMs, stored)
    scope.coroutineContext.cancelChildren()
  }
}
