package io.github.frozik.callsfilter.screening.adapters.android

import android.content.Context
import io.github.frozik.callsfilter.screening.application.AfterDecision
import io.github.frozik.callsfilter.screening.application.AutoReply
import io.github.frozik.callsfilter.screening.application.RejectionSummaries
import io.github.frozik.callsfilter.screening.application.RejectionSummariesAfter
import io.github.frozik.callsfilter.screening.application.ScreenCall
import io.github.frozik.callsfilter.screening.application.WhereToAsk

/** The module's composition root: every adapter is built here once per process, and nowhere else. */
class ScreeningRuntime private constructor(context: Context) {
  private val application = context.applicationContext
  val database = LocalDatabase.of(application)
  private val settings = SettingsTable(database)
  val numberingSeed = NumberingSeed(application.assets, database)
  val rulesets = RulesetStore(SqliteRulesetRow(database))
  val runtimeState = SettingsRuntimeState(settings)
  val pause = PauseControl(application, runtimeState)
  val pendingAsks = SettingsPendingAsks(settings) { System.currentTimeMillis() }
  val whereToNotification = WhereToNotification(application)
  val country = TelephonyNetworkCountry(application, settings)
  val journal = SqliteCallJournal(database) { runtimeState.retentionDays() }
  val diagnostics = SqliteDiagnostics(database) { System.currentTimeMillis() }
  val callLogRows = CallLogRowReport(application.contentResolver, diagnostics)
  private val calendarEvents = DeviceCalendarEvents(application.contentResolver)
  val summaries =
    RejectionSummaries(
      SettingsSummaryStore(settings),
      SummaryNotification(application),
      AlarmSummaryAlarm(application),
      calendarEvents,
      SystemMomentClock,
    )
  val screenCall =
    ScreenCall(
      rulesets = rulesets,
      callers = PhoneCallerResolver(application.contentResolver),
      journal = journal,
      runtime = runtimeState,
      calendar = calendarEvents,
      country = country,
      clock = SystemMomentClock,
      diagnostics = diagnostics,
      after =
      ScreenedBroadcast(
        application,
        AutoReply(
          SmsManagerSender(application),
          SettingsAutoReplyLedger(settings),
          country,
          diagnostics,
          WhereToAsk(
            pendingAsks,
            RejectionSummariesAfter(summaries, AfterDecision { _, _, _ -> }),
          ),
        ),
      ),
    )

  companion object {
    @Volatile private var instance: ScreeningRuntime? = null

    fun of(context: Context): ScreeningRuntime = instance ?: synchronized(this) { instance ?: ScreeningRuntime(context).also { instance = it } }
  }
}
