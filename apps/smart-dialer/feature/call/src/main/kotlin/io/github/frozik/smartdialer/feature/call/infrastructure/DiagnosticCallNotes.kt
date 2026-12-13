package io.github.frozik.smartdialer.feature.call.infrastructure

import io.github.frozik.smartdialer.core.diagnostics.DiagnosticsJournal
import io.github.frozik.smartdialer.feature.call.application.CallNotes

internal const val LOG_TAG = "SmartDialerCall"

/** The call path's notes, in the diagnostics: when the caller's name came, and keys pressed while a call was checked. */
class DiagnosticCallNotes(private val diagnostics: DiagnosticsJournal) : CallNotes {
  override fun volumeWhileChecking(callId: String) = diagnostics.record("volume-while-checking", emptyMap())

  override fun nameArrived(callId: String, afterMs: Long) = diagnostics.record("name-arrived", mapOf("after_ms" to afterMs))
}
