package io.github.frozik.smartdialer.feature.call.infrastructure

import android.content.Context
import android.util.Log
import io.github.frozik.smartdialer.core.diagnostics.DiagnosticsJournal
import io.github.frozik.smartdialer.feature.call.application.CallGate
import io.github.frozik.smartdialer.feature.call.application.CallPorts
import io.github.frozik.smartdialer.feature.call.application.CallScreenPresence
import io.github.frozik.smartdialer.feature.call.application.CallSessions
import kotlinx.coroutines.CoroutineExceptionHandler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob

/** The call sessions on the phone's own clock, timer, wakelock and sound; events run on the main thread. */
fun androidCallSessions(context: Context, gate: CallGate, screen: CallScreenPresence, diagnostics: DiagnosticsJournal): CallSessions = CallSessions(
  CallPorts(
    clock = SystemCallClock,
    timer = MainThreadDeadlineTimer(),
    wake = PowerWakeHold(context),
    sound = SystemCallSound(context),
    gate = gate,
    notes = DiagnosticCallNotes(diagnostics),
    screen = screen,
  ),
  CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate + gateFailure),
)

/** A gate that throws never answers: the call rings when its budget runs out, and the process lives on. */
private val gateFailure = CoroutineExceptionHandler { _, error -> Log.e(LOG_TAG, "the gate failed; the call rings at its deadline", error) }
