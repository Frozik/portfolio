package io.github.frozik.smartdialer.app.e2e

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.telecom.TelecomManager
import io.github.frozik.smartdialer.app.SmartDialerApplication
import io.github.frozik.smartdialer.app.calls.DebugNameHold
import io.github.frozik.smartdialer.app.calls.LedgerMarks
import io.github.frozik.smartdialer.feature.call.application.CallView
import io.github.frozik.smartdialer.feature.call.domain.SessionPhase
import io.github.frozik.smartdialer.feature.calllog.domain.sectionsOf
import io.github.frozik.smartdialer.feature.calllog.infrastructure.ContentCallLog
import io.github.frozik.smartdialer.feature.screening.infrastructure.Screening_ledger
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId

private const val COMMAND_EXTRA = "command"
private const val HOLD_MS_EXTRA = "ms"
private const val NUMBER_EXTRA = "number"
private const val MODE_EXTRA = "mode"
private const val LEDGER_ROWS = 20L
private const val LOG_ROWS = 10

/**
 * The e2e build's command channel: `adb shell am broadcast -n <pkg>/.e2e.E2eCommands --es command
 * <name>` answers what the app holds as JSON in the result data. Only senders holding DUMP — the
 * shell — reach it, and no other build has it.
 */
class E2eCommands : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val graph = (context.applicationContext as SmartDialerApplication).graph
    resultData =
      when (val command = intent.getStringExtra(COMMAND_EXTRA)) {
        "ping" -> JSONObject().put("ok", true)

        "calls" ->
          JSONObject().put("calls", JSONArray(graph.callSessions.calls.value.map(::callJson)))

        "hold-name" -> {
          DebugNameHold.heldMs = intent.getLongExtra(HOLD_MS_EXTRA, 0)
          JSONObject().put("heldMs", DebugNameHold.heldMs)
        }

        "answer" -> {
          val ringing = graph.callSessions.calls.value.firstOrNull { it.phase is SessionPhase.Ringing }
          ringing?.let { graph.callSessions.telecomOf(it.id)?.answer() }
          JSONObject().put("answered", ringing?.id)
        }

        "dial" -> {
          graph.dialpad.fill(intent.getStringExtra(NUMBER_EXTRA).orEmpty())
          graph.dialpad.call()
          JSONObject().put("dialled", true)
        }

        "merge" -> {
          val front = graph.callSessions.calls.value.firstOrNull { it.phase == SessionPhase.Active && it.details.canMerge }
          front?.let { graph.callSessions.telecomOf(it.id)?.merge() }
          JSONObject().put("merged", front?.id)
        }

        "hang-up" -> {
          graph.callSessions.calls.value.forEach { graph.callSessions.telecomOf(it.id)?.disconnect() }
          JSONObject().put("hungUp", graph.callSessions.calls.value.size)
        }

        "log" -> {
          val entries = runBlocking(Dispatchers.IO) { ContentCallLog(context).entries().first() }
          val groups = sectionsOf(entries, LocalDate.now(), ZoneId.systemDefault()).flatMap { it.groups }.take(LOG_ROWS)
          val marks = runBlocking { LedgerMarks(graph.screeningLedger, graph.ownRuleset).marks(groups.map { it.latest.at.toEpochMilli() }) }
          JSONObject().put(
            "rows",
            JSONArray(
              groups.map {
                JSONObject().put("number", it.latest.number).put("kind", it.latest.kind.name).put("count", it.count).put("blocked", it.latest.blocked)
                  .put("filterGroup", marks[it.latest.at.toEpochMilli()]?.group)
              },
            ),
          )
        }

        "ledger" -> JSONObject().put("rows", JSONArray(graph.screeningLedger.recent(LEDGER_ROWS).map(::ledgerJson)))

        "crash" -> {
          Handler(Looper.getMainLooper()).post { error("a crash the e2e test asked for") }
          JSONObject().put("crashing", true)
        }

        else -> otherCommand(context, graph, command, intent)
      }.toString()
  }

  private fun ledgerJson(row: Screening_ledger) = JSONObject()
    .put("creationTimeMs", row.creation_time_ms)
    .put("number", row.number)
    .put("verdict", row.verdict)
    .put("bypass", row.bypass)
    .put("firstStage", row.first_stage)
    .put("nameWaitMs", row.name_wait_ms)
    .put("ringMs", row.ring_ms)
    .put("end", row.end_cause)
    .put("handedOff", row.handed_off == 1L)
    .put("groupId", row.group_id)

  private fun callJson(call: CallView) =
    JSONObject().put("id", call.id).put("phase", call.phase::class.simpleName).put("numberShown", call.numberShown).put("conference", call.details.conference.name)
}

/** A command of one of the groups beyond the calls themselves, or an error naming an unknown one. */
private fun otherCommand(context: android.content.Context, graph: io.github.frozik.smartdialer.app.AppGraph, command: String?, intent: android.content.Intent): JSONObject =
  filterCommand(context, graph, command, intent)
    ?: emergencyCommand(context, graph, command)
    ?: deviceCommand(context, command, intent)
    ?: JSONObject().put("error", "unknown command $command")

/** The emergency calls' commands: the system dialer's call screen, the last emergency mark; null for another command. */
private fun emergencyCommand(context: android.content.Context, graph: io.github.frozik.smartdialer.app.AppGraph, command: String?): JSONObject? = when (command) {
  "show-call-screen" -> {
    context.getSystemService(TelecomManager::class.java).showInCallScreen(false)
    JSONObject().put("shown", true)
  }

  "remind-now" -> {
    val number = android.net.Uri.fromParts("tel", "0612345677", null)
    context.sendBroadcast(
      android.content.Intent("io.github.frozik.smartdialer.calllog.REMIND_NOW")
        .setClassName(context, "io.github.frozik.smartdialer.feature.calllog.infrastructure.MissedCallActions")
        .setData(number)
        .putExtra("caller", "Test"),
    )
    JSONObject().put("sent", true)
  }

  "clip" -> {
    val text = "Call me: 06 1234 5676"
    context.getSystemService(android.content.ClipboardManager::class.java).setPrimaryClip(android.content.ClipData.newPlainText("number", text))
    JSONObject().put("copied", text)
  }

  "emergency-mark" -> JSONObject().put("mark", graph.emergencyMarks.read()?.let { JSONObject().put("atWallMs", it.atWallMs).put("source", it.source.name) })

  else -> null
}

/**
 * The phone's own settings a test changes: the ringer mode as the volume panel sets it. The shell's
 * `cmd audio set-ringer-mode` exists only from Android 15, and the dialer runs from Android 14.
 */
private fun deviceCommand(context: android.content.Context, command: String?, intent: android.content.Intent): JSONObject? = when (command) {
  "ringer-mode" -> {
    val audio = context.getSystemService(android.media.AudioManager::class.java)
    audio.ringerMode =
      when (intent.getStringExtra(MODE_EXTRA)) {
        "VIBRATE" -> android.media.AudioManager.RINGER_MODE_VIBRATE
        else -> android.media.AudioManager.RINGER_MODE_NORMAL
      }
    JSONObject().put("ringerMode", audio.ringerMode)
  }

  else -> null
}
