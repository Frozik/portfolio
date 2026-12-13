package io.github.frozik.smartdialer.feature.screening.infrastructure

import app.cash.sqldelight.driver.jdbc.sqlite.JdbcSqliteDriver
import io.github.frozik.smartdialer.feature.screening.domain.FirstStage
import io.github.frozik.smartdialer.feature.screening.domain.LedgerBypass
import io.github.frozik.smartdialer.feature.screening.domain.LedgerEnd
import io.github.frozik.smartdialer.feature.screening.domain.LedgerEntry
import io.github.frozik.smartdialer.feature.screening.domain.LedgerVerdict
import io.github.frozik.smartdialer.feature.screening.domain.ScreeningOutcome
import org.junit.Assert.assertEquals
import org.junit.Test

private const val DAY_MS = 24L * 60 * 60 * 1000

private const val FIRST_LEDGER =
  """
  CREATE TABLE screening_ledger (
    creation_time_ms INTEGER NOT NULL PRIMARY KEY, number TEXT, verdict TEXT NOT NULL, first_stage TEXT NOT NULL,
    before_unlock INTEGER NOT NULL, name_wait_ms INTEGER, ring_ms INTEGER, hfp_rang INTEGER NOT NULL,
    answered_while_waiting INTEGER NOT NULL, end_cause TEXT NOT NULL, handed_off INTEGER NOT NULL
  )
  """

class SqlScreeningLedgerTest {
  private val queries = ScreeningDatabase(JdbcSqliteDriver(JdbcSqliteDriver.IN_MEMORY).also { ScreeningDatabase.Schema.create(it) }).screeningLedgerQueries

  private fun ledger() = SqlScreeningLedger({ queries }, Runnable::run)

  private fun entry(at: Long) = LedgerEntry(
    creationTimeMs = at,
    number = "+31850000001",
    verdict = LedgerVerdict.PASS,
    bypass = null,
    firstStage = FirstStage.NOT_OURS,
    beforeUnlock = true,
    nameWaitMs = null,
    outcome = ScreeningOutcome(ringMs = 9_000, hfpRang = false, answeredWhileWaiting = false, end = LedgerEnd.MISSED, handedOff = false),
  )

  @Test
  fun `a call is one row, newest first, a repeated write of it replaces it`() {
    ledger().run {
      record(entry(1_000))
      record(entry(2_000))
      record(entry(2_000))
    }
    val rows = ledger().recent(limit = 10)
    assertEquals(listOf(2_000L, 1_000L), rows.map { it.creation_time_ms })
    assertEquals(listOf("PASS", "NOT_OURS", 1L, 9_000L, "MISSED"), rows.first().let { listOf(it.verdict, it.first_stage, it.before_unlock, it.ring_ms, it.end_cause) })
  }

  @Test
  fun `a journal from before the emergency bypass keeps its rows and takes the reason`() {
    val driver = JdbcSqliteDriver(JdbcSqliteDriver.IN_MEMORY)
    driver.execute(null, FIRST_LEDGER, 0)
    driver.execute(null, "INSERT INTO screening_ledger VALUES (1000, NULL, 'PASS', 'NOT_OURS', 0, NULL, NULL, 0, 0, 'MISSED', 0)", 0)

    ScreeningDatabase.Schema.migrate(driver, oldVersion = 1, newVersion = ScreeningDatabase.Schema.version)
    val migrated = ScreeningDatabase(driver).screeningLedgerQueries
    SqlScreeningLedger({ migrated }, Runnable::run).record(entry(2_000).copy(bypass = LedgerBypass.EMERGENCY_NUMBER))

    assertEquals(listOf("EMERGENCY_NUMBER", null), migrated.recent(10).executeAsList().map { it.bypass })
  }

  @Test
  fun `a new process forgets calls older than ninety days`() {
    ledger().record(entry(1 * DAY_MS))
    ledger().record(entry(100 * DAY_MS))
    assertEquals(listOf(100 * DAY_MS), ledger().recent(limit = 10).map { it.creation_time_ms })
  }
}
