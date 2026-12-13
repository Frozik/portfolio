package io.github.frozik.smartdialer.feature.screening.infrastructure

import io.github.frozik.smartdialer.core.database.SchemaSet
import io.github.frozik.smartdialer.feature.screening.application.DecisionLine
import io.github.frozik.smartdialer.feature.screening.application.RecentDecisions
import io.github.frozik.smartdialer.feature.screening.application.RejectionMemory
import io.github.frozik.smartdialer.feature.screening.application.ScreeningLedger
import io.github.frozik.smartdialer.feature.screening.domain.LedgerEntry
import java.util.concurrent.Executor

/** Rows older than this are forgotten, as Calls Filter forgets them. */
private const val RETENTION_MS = 90L * 24 * 60 * 60 * 1000

/** The screening feature's tables in the shared database. */
val ScreeningSchema = SchemaSet("screening", ScreeningDatabase.Schema)

/** The journal in the device-protected database; a new process first forgets what is past the retention. */
class SqlScreeningLedger(private val queries: () -> ScreeningLedgerQueries, private val writer: Executor) :
  ScreeningLedger,
  RejectionMemory,
  RecentDecisions {
  private var pruned = false

  override fun record(entry: LedgerEntry) = writer.execute {
    val ledger = queries()
    if (!pruned) {
      ledger.forgetBefore(entry.creationTimeMs - RETENTION_MS)
      pruned = true
    }
    ledger.put(
      Screening_ledger(
        creation_time_ms = entry.creationTimeMs,
        number = entry.number,
        verdict = entry.verdict.name,
        first_stage = entry.firstStage.name,
        before_unlock = entry.beforeUnlock.asLong(),
        name_wait_ms = entry.nameWaitMs,
        ring_ms = entry.outcome.ringMs,
        hfp_rang = entry.outcome.hfpRang.asLong(),
        answered_while_waiting = entry.outcome.answeredWhileWaiting.asLong(),
        end_cause = entry.outcome.end.name,
        handed_off = entry.outcome.handedOff.asLong(),
        bypass = entry.bypass?.name,
        group_id = entry.groupId,
      ),
    )
  }

  /** The latest rows, newest first; reads the disk. */
  override fun lastRejectedAt(number: String, sinceMs: Long): Long? = queries().lastRejectedAt(number, sinceMs).executeAsOneOrNull()?.at

  override fun latest(limit: Int): List<DecisionLine> = recent(limit.toLong()).map { DecisionLine(it.creation_time_ms, it.number, it.verdict, it.group_id) }

  fun recent(limit: Long): List<Screening_ledger> = queries().recent(limit).executeAsList()

  private fun Boolean.asLong() = if (this) 1L else 0L
}
