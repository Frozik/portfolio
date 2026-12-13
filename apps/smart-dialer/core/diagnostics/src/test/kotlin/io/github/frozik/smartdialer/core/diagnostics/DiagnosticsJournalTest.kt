package io.github.frozik.smartdialer.core.diagnostics

import app.cash.sqldelight.driver.jdbc.sqlite.JdbcSqliteDriver
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test

private const val DAY_MS = 24L * 60 * 60 * 1000

class DiagnosticsJournalTest {
  private val driver = JdbcSqliteDriver(JdbcSqliteDriver.IN_MEMORY).also { DiagnosticsDatabase.Schema.create(it) }
  private val queries = DiagnosticsDatabase(driver).diagnosticsQueries
  private var now = 100 * DAY_MS

  private fun diagnostics() = DiagnosticsJournal({ queries }, { now }, Runnable::run)

  @Test
  fun `an event comes back as one JSON line with its time and kind`() {
    diagnostics().record("name-arrived", mapOf("after_ms" to 700L, "hidden" to false))

    val line = JSONObject(diagnostics().export().single())

    assertEquals(listOf(100 * DAY_MS, "name-arrived", 700L, false), listOf(line.getLong("at"), line.getString("kind"), line.getLong("after_ms"), line.getBoolean("hidden")))
  }

  @Test
  fun `a new process forgets what is older than two weeks`() {
    now = 80 * DAY_MS
    diagnostics().record("old", emptyMap())
    now = 99 * DAY_MS
    diagnostics().record("recent", emptyMap())

    now = 100 * DAY_MS
    diagnostics().record("now", emptyMap())

    assertEquals(listOf("recent", "now"), diagnostics().export().map { JSONObject(it).getString("kind") })
  }
}
