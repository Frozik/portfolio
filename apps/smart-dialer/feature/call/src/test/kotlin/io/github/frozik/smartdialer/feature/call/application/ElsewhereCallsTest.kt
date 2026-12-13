package io.github.frozik.smartdialer.feature.call.application

import io.github.frozik.smartdialer.feature.call.domain.SessionPhase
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
class ElsewhereCallsTest {
  private val scope = TestScope()
  private val systemCall = MutableStateFlow(false)
  private val ours = MutableStateFlow(emptyList<CallView>())
  private val system =
    object : SystemCalls {
      override fun live() = systemCall

      override fun open() = Unit
    }
  private val shown = mutableListOf<Boolean>()

  private fun watch() {
    scope.launch { ElsewhereCalls(system, ours).shown().collect(shown::add) }
    scope.runCurrent()
  }

  @Test
  fun `a call the phone's own dialer draws shows once it has lasted past the settling time`() {
    watch()
    systemCall.value = true
    scope.advanceTimeBy(ELSEWHERE_SETTLE_MS - 1)
    assertEquals(listOf(false), shown)

    scope.advanceTimeBy(2)
    assertEquals(listOf(false, true), shown)
    scope.cancelWatch()
  }

  @Test
  fun `a call the dialer itself draws is never elsewhere, even before its own screen settles`() {
    watch()
    systemCall.value = true
    scope.advanceTimeBy(ELSEWHERE_SETTLE_MS / 2)
    ours.value = listOf(CallView("call-1", SessionPhase.Dialing, number = null))
    scope.advanceTimeBy(ELSEWHERE_SETTLE_MS * 2)

    assertEquals(listOf(false), shown)
    scope.cancelWatch()
  }

  private fun TestScope.cancelWatch() = coroutineContext.cancelChildren()
}
