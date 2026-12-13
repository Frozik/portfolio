package io.github.frozik.smartdialer.feature.calllog.presentation

import android.app.SearchManager
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.ContactsContract
import android.util.Log
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.frozik.smartdialer.feature.calllog.application.CallFilter
import io.github.frozik.smartdialer.feature.calllog.application.CallLogModel
import io.github.frozik.smartdialer.feature.calllog.application.MissedCallsAlert
import io.github.frozik.smartdialer.feature.calllog.domain.CallKind
import io.github.frozik.smartdialer.feature.calllog.domain.CallLogEntry
import io.github.frozik.smartdialer.feature.calllog.domain.MarkVerdict
import kotlinx.coroutines.launch
import java.time.Clock
import java.time.LocalDate
import java.util.Locale

private const val LOG_TAG = "SmartDialerCallLog"

/** What the log's screens draw from: the model, the skin that draws them, the phone's clock for the days. */
data class CallLogScreens(val model: CallLogModel, val skin: CallLogSkin, val clock: Clock, val missed: MissedCallsAlert)

/** The Home tab's call log: the model's sections drawn by the skin; «History» goes where [onHistory] takes it. */
@Composable
fun CallLogTab(screens: CallLogScreens, routes: LogRoutes, modifier: Modifier = Modifier, header: @Composable () -> Unit = {}) {
  val (model, skin, clock) = screens
  val missed = screens.missed
  val scope = rememberCoroutineScope()
  LifecycleResumeEffect(missed) {
    scope.launch { missed.seen() }
    onPauseOrDispose {}
  }
  val sections by model.sections.collectAsStateWithLifecycle(emptyList())
  val filter by model.filter.collectAsStateWithLifecycle()
  val context = LocalContext.current
  val locale = context.resources.configuration.locales[0]
  val today = LocalDate.now(clock)
  val go by rememberUpdatedState(routes)
  val actions =
    remember(model) {
      object : CallLogActions {
        override fun choose(filter: LogFilter) = model.choose(CallFilter.valueOf(filter.name))

        override fun call(number: String) = model.call(number)

        override fun message(number: String) = context.message(number)

        override fun history(number: String) = go.history(number)

        override fun openContact(contact: String) = go.contact(contact)

        override fun copy(number: String) = context.copy(number)

        override fun editBeforeCall(number: String) = go.dial(number)

        override fun block(number: String) = model.block(number)

        override fun unblock(number: String) = model.unblock(number)

        override fun delete(row: LogRow) = model.delete(row.ids)

        override fun toGroup(number: String) = go.toGroup(number)

        override fun addContact(number: String) =
          context.start(Intent(Intent.ACTION_INSERT, ContactsContract.Contacts.CONTENT_URI).putExtra(ContactsContract.Intents.Insert.PHONE, number))

        override fun searchWeb(number: String) = context.start(Intent(Intent.ACTION_WEB_SEARCH).putExtra(SearchManager.QUERY, number))
      }
    }
  val shown =
    sections.map { section ->
      LogSection(
        LogDay.valueOf(section.day.name),
        section.groups.map { group ->
          val call = group.latest
          LogRow(
            call.id,
            call.number,
            call.name,
            call.kind.shown(),
            group.count,
            timeOf(call.at, today, clock.zone, locale),
            call.place,
            call.photo,
            call.contactUri,
            group.calls.map { it.id },
            call.blocked,
            call.sim,
            call.mark?.let { LoggedFilter(it.verdict == MarkVerdict.REJECTED, it.group) },
          )
        },
      )
    }
  skin.CallLog(CallLogState(LogFilter.valueOf(filter.name), shown), actions, modifier, header)
}

/** A number's history: every call with it, newest first. */
@Composable
fun HistoryScreen(screens: CallLogScreens, number: String, routes: LogRoutes, onBack: () -> Unit, modifier: Modifier = Modifier) {
  val (model, skin, clock) = screens
  val calls by remember(number) { model.historyOf(number) }.collectAsStateWithLifecycle(emptyList())
  val context = LocalContext.current
  val locale = context.resources.configuration.locales[0]
  val today = LocalDate.now(clock)
  val back by rememberUpdatedState(onBack)
  val go by rememberUpdatedState(routes)
  val ids by rememberUpdatedState(calls.map { it.id })
  val actions =
    remember(model) {
      object : HistoryActions {
        override fun copy(number: String) = context.copy(number)

        override fun editBeforeCall(number: String) = go.dial(number)

        override fun block(number: String) = model.block(number)

        override fun unblock(number: String) = model.unblock(number)

        override fun delete(row: LogRow) {
          model.delete(ids)
          back()
        }

        override fun toGroup(number: String) = go.toGroup(number)

        override fun searchWeb(number: String) = context.start(Intent(Intent.ACTION_WEB_SEARCH).putExtra(SearchManager.QUERY, number))

        override fun call(number: String) = model.call(number)

        override fun message(number: String) = context.message(number)

        override fun openContact(contact: String) = go.contact(contact)

        override fun back() = back()
      }
    }
  val latest = calls.firstOrNull()
  skin.History(
    HistoryState(
      number,
      latest?.name,
      latest?.place,
      calls.map {
        it.historyRow(today, clock, locale)
      },
      latest?.photo,
      latest?.contactUri,
      latest?.blocked == true,
    ),
    actions,
    modifier,
  )
}

private fun CallLogEntry.historyRow(today: LocalDate, clock: Clock, locale: Locale) =
  HistoryRow(id, kind.shown(), timeOf(at, today, clock.zone, locale), durationOf(durationSeconds, locale))

private fun CallKind.shown() = LoggedKind.valueOf(name)

/** Where the log leads out of itself: a number's history, a contact's card, the keypad. */
data class LogRoutes(val history: (String) -> Unit, val contact: (String) -> Unit, val dial: (String) -> Unit, val toGroup: (String) -> Unit)

/** A text message to the number, in whatever app the user keeps for messages. */
private fun Context.message(number: String) = start(Intent(Intent.ACTION_SENDTO, Uri.fromParts("smsto", number, null)))

private fun Context.start(intent: Intent) {
  try {
    startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  } catch (none: ActivityNotFoundException) {
    Log.w(LOG_TAG, "no app takes ${intent.action}", none)
  }
}

private fun Context.copy(number: String) {
  getSystemService(ClipboardManager::class.java)?.setPrimaryClip(ClipData.newPlainText(number, number))
}
