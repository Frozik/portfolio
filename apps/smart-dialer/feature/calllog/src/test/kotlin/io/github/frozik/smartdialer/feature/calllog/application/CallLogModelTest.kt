package io.github.frozik.smartdialer.feature.calllog.application

import io.github.frozik.smartdialer.feature.calllog.domain.CallKind
import io.github.frozik.smartdialer.feature.calllog.domain.CallLogEntry
import io.github.frozik.smartdialer.feature.calllog.domain.FilterMark
import io.github.frozik.smartdialer.feature.calllog.domain.MarkVerdict
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.Clock
import java.time.Instant
import java.time.ZoneId

class CallLogModelTest {
  private val now = Instant.parse("2026-12-04T15:00:00Z")
  private val entries =
    listOf(
      CallLogEntry(1, "+31600000001", null, CallKind.MISSED, now.minusSeconds(60), 0, null),
      CallLogEntry(2, "+31600000002", "Anna", CallKind.OUTGOING, now.minusSeconds(120), 30, null, contactUri = "lookup/1"),
    )

  private val editor =
    object : CallLogEditor {
      val done = mutableListOf<String>()

      override suspend fun delete(ids: List<Long>) {
        done += "delete $ids"
      }

      override suspend fun clear() {
        done += "clear"
      }

      override suspend fun block(number: String) {
        done += "block $number"
      }

      override suspend fun unblock(number: String) {
        done += "unblock $number"
      }
    }

  private fun model(scope: kotlinx.coroutines.CoroutineScope, placed: MutableList<String> = mutableListOf()) =
    CallLogModel({ flowOf(entries) }, editor, placed::add, Clock.fixed(now, ZoneId.of("Europe/Amsterdam")), scope)

  @Test
  fun `the missed chip leaves only the missed calls`() = runTest {
    val model = model(backgroundScope)
    model.choose(CallFilter.MISSED)
    val shown = model.sections.first { sections -> sections.isNotEmpty() }
    assertEquals(listOf(1L), shown.flatMap { it.groups }.map { it.latest.id })
  }

  @Test
  fun `a number's history holds only its calls`() = runTest {
    val model = model(backgroundScope)
    assertEquals(listOf(2L), model.historyOf("+31600000002").first { it.isNotEmpty() }.map { it.id })
  }

  @Test
  fun `the contacts chip leaves the calls of contacts, and spam stays empty while no filter sorts it`() = runTest {
    val model = model(backgroundScope)
    model.choose(CallFilter.CONTACTS)
    assertEquals(listOf(2L), model.sections.first { it.isNotEmpty() }.flatMap { it.groups }.map { it.latest.id })
    model.choose(CallFilter.SPAM)
    assertEquals(emptyList<Any>(), model.sections.first { it.isEmpty() })
  }

  @Test
  fun `deleting a folded line deletes every call it folds`() = runTest {
    val model = model(backgroundScope)
    model.delete(listOf(1L, 3L))
    testScheduler.runCurrent()
    assertEquals(listOf("delete [1, 3]"), editor.done)
  }

  @Test
  fun `a call the filter turned away carries its mark into the log`() = runTest {
    val marked = FilterMarks { times -> times.filter { it == now.minusSeconds(60).toEpochMilli() }.associateWith { FilterMark(MarkVerdict.REJECTED, "Couriers") } }
    val model = CallLogModel({ flowOf(entries) }, editor, {}, Clock.fixed(now, ZoneId.of("Europe/Amsterdam")), backgroundScope, marked)

    val shown = model.sections.first { it.isNotEmpty() }.flatMap { it.groups }.associate { it.latest.id to it.latest.mark }

    assertEquals(mapOf(1L to FilterMark(MarkVerdict.REJECTED, "Couriers"), 2L to null), shown)
  }
}
