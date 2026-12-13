package io.github.frozik.smartdialer.app

import android.app.role.RoleManager
import android.content.Context
import android.os.Build
import android.os.UserManager
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import io.github.frozik.smartdialer.app.calls.GroupCalls
import io.github.frozik.smartdialer.app.calls.LedgerMarks
import io.github.frozik.smartdialer.app.calls.OneRingQuiet
import io.github.frozik.smartdialer.app.calls.ScreeningCallGate
import io.github.frozik.smartdialer.app.calls.nameHold
import io.github.frozik.smartdialer.app.settings.OnboardingSettings
import io.github.frozik.smartdialer.app.settings.PromoSettings
import io.github.frozik.smartdialer.app.settings.UiDatabase
import io.github.frozik.smartdialer.app.settings.UiSettings
import io.github.frozik.smartdialer.app.shell.CallSwitches
import io.github.frozik.smartdialer.app.shell.FilterScreens
import io.github.frozik.smartdialer.app.shell.RulesOrigin
import io.github.frozik.smartdialer.app.shell.Setting
import io.github.frozik.smartdialer.app.shell.SettingsHooks
import io.github.frozik.smartdialer.app.shell.ShellMenu
import io.github.frozik.smartdialer.app.shell.ShellNotices
import io.github.frozik.smartdialer.app.shell.ShellScreens
import io.github.frozik.smartdialer.app.skin.GetpropProperties
import io.github.frozik.smartdialer.app.skin.Skins
import io.github.frozik.smartdialer.core.database.SchemaSet
import io.github.frozik.smartdialer.core.database.openDeviceDatabase
import io.github.frozik.smartdialer.core.database.prepareSchemaSets
import io.github.frozik.smartdialer.core.design.skin.Skin
import io.github.frozik.smartdialer.core.design.skin.ThemeMode
import io.github.frozik.smartdialer.core.design.skin.chooseSkin
import io.github.frozik.smartdialer.core.design.skin.detectShell
import io.github.frozik.smartdialer.core.diagnostics.DiagnosticsDatabase
import io.github.frozik.smartdialer.core.diagnostics.DiagnosticsJournal
import io.github.frozik.smartdialer.core.diagnostics.DiagnosticsSchema
import io.github.frozik.smartdialer.core.phone.EmergencyMarks
import io.github.frozik.smartdialer.core.phone.TelecomCallPlacer
import io.github.frozik.smartdialer.core.phone.TelephonyEmergencyNumbers
import io.github.frozik.smartdialer.feature.call.application.CallAudio
import io.github.frozik.smartdialer.feature.call.application.ElsewhereCalls
import io.github.frozik.smartdialer.feature.call.infrastructure.ContactFaces
import io.github.frozik.smartdialer.feature.call.infrastructure.TelecomSystemCalls
import io.github.frozik.smartdialer.feature.call.infrastructure.androidCallSessions
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenActions
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenLook
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenState
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenVisibility
import io.github.frozik.smartdialer.feature.calllog.application.CallLogModel
import io.github.frozik.smartdialer.feature.calllog.application.MissedCallsAlert
import io.github.frozik.smartdialer.feature.calllog.infrastructure.ContentCallLog
import io.github.frozik.smartdialer.feature.calllog.infrastructure.ContentCallLogEditor
import io.github.frozik.smartdialer.feature.calllog.infrastructure.ContentMissedCalls
import io.github.frozik.smartdialer.feature.calllog.infrastructure.MissedNotifications
import io.github.frozik.smartdialer.feature.calllog.presentation.CallLogScreens
import io.github.frozik.smartdialer.feature.contacts.application.ContactsModel
import io.github.frozik.smartdialer.feature.contacts.infrastructure.ContentContactBook
import io.github.frozik.smartdialer.feature.contacts.infrastructure.ContentContactWriter
import io.github.frozik.smartdialer.feature.contacts.infrastructure.FavouriteShortcuts
import io.github.frozik.smartdialer.feature.dialpad.application.CallPlacer
import io.github.frozik.smartdialer.feature.dialpad.application.DialpadModel
import io.github.frozik.smartdialer.feature.dialpad.application.KeySuggestions
import io.github.frozik.smartdialer.feature.dialpad.domain.Suggestion
import io.github.frozik.smartdialer.feature.dialpad.infrastructure.CallLogLastOutgoing
import io.github.frozik.smartdialer.feature.dialpad.infrastructure.SystemKeyTones
import io.github.frozik.smartdialer.feature.dialpad.infrastructure.TelephonyDialerCodes
import io.github.frozik.smartdialer.feature.onboarding.application.OnboardingModel
import io.github.frozik.smartdialer.feature.onboarding.infrastructure.AndroidDeviceFacts
import io.github.frozik.smartdialer.feature.screening.application.AutoReply
import io.github.frozik.smartdialer.feature.screening.application.EmergencyCardModel
import io.github.frozik.smartdialer.feature.screening.application.FilterRules
import io.github.frozik.smartdialer.feature.screening.application.NameGate
import io.github.frozik.smartdialer.feature.screening.domain.NAME_BUDGET_MS
import io.github.frozik.smartdialer.feature.screening.infrastructure.AndroidEmergencyFacts
import io.github.frozik.smartdialer.feature.screening.infrastructure.AndroidSmsSender
import io.github.frozik.smartdialer.feature.screening.infrastructure.AndroidUnlockState
import io.github.frozik.smartdialer.feature.screening.infrastructure.DeviceCalendarEvents
import io.github.frozik.smartdialer.feature.screening.infrastructure.ImportedRuleset
import io.github.frozik.smartdialer.feature.screening.infrastructure.OwnRuleset
import io.github.frozik.smartdialer.feature.screening.infrastructure.PhoneCallers
import io.github.frozik.smartdialer.feature.screening.infrastructure.RejectionSummary
import io.github.frozik.smartdialer.feature.screening.infrastructure.ScreeningDatabase
import io.github.frozik.smartdialer.feature.screening.infrastructure.ScreeningSchema
import io.github.frozik.smartdialer.feature.screening.infrastructure.SqlScreeningLedger
import io.github.frozik.smartdialer.feature.screening.infrastructure.StoredAutoReplies
import io.github.frozik.smartdialer.feature.screening.infrastructure.StoredPause
import io.github.frozik.smartdialer.feature.screening.infrastructure.SystemMoments
import io.github.frozik.smartdialer.feature.screening.infrastructure.SystemScreeningClock
import io.github.frozik.smartdialer.feature.screening.infrastructure.TelephonyRoaming
import io.github.frozik.smartdialer.feature.search.application.SearchModel
import io.github.frozik.smartdialer.feature.search.infrastructure.ContentContacts
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.onStart
import java.time.Clock
import java.util.Locale
import java.util.concurrent.Executors

private const val DATABASE_FILE = "smart-dialer.db"

/** How the app looks right now: the skin and the theme mode the user's settings and the shell pick. */
data class Look(val skin: Skin, val theme: ThemeMode)

/**
 * The composition root: everything is made on first use, nothing at the process's start, so a
 * call's in-call service never waits for what the screens need.
 */
class AppGraph(private val context: Context) {
  private val sessions =
    lazy {
      androidCallSessions(
        context,
        ScreeningCallGate(
          NameGate(SystemScreeningClock, nameHold, screeningLedger, AndroidUnlockState(context), filterRules, {
            nameWaitMs
          }, autoReply, rejections, OneRingQuiet(context, { missedCalls }, { oneRingHeld }, screensScope)),
        ),
        CallScreenVisibility,
        diagnostics,
      )
    }
  val callSessions by sessions

  val callAudio = CallAudio()

  val callerFaces = ContactFaces(context)

  private val screensScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)

  private val emergencyNumbers by lazy { TelephonyEmergencyNumbers(context) }

  /** The last emergency call placed, kept through the process's death. */
  val emergencyMarks by lazy { EmergencyMarks(context) }

  private val callPlacer by lazy { TelecomCallPlacer(context, emergencyNumbers, emergencyMarks) }

  /** The process's dialpad: what is dialled survives switching tabs and leaving the app, as long as the process lives. */
  private val search by lazy { SearchModel(ContentContacts(context), callPlacer::place, screensScope) }

  /** The keys' contacts come from the search: the two features meet only here. */
  private val keySuggestions =
    KeySuggestions { keys ->
      search.byKeys(keys).map { matches -> matches.map { Suggestion(it.phone.contactId, it.phone.name, it.nameMatch, it.phone.label, it.phone.number, it.phone.photo) } }
    }

  val dialpad by lazy {
    DialpadModel(
      CallPlacer(callPlacer::place),
      CallLogLastOutgoing(context),
      SystemKeyTones(context),
      keySuggestions,
      emergencyNumbers::isEmergency,
      TelephonyDialerCodes(context),
      screensScope,
    ) { key -> speedDials[key] }
  }

  private val contacts by lazy { ContactsModel(ContentContactBook(context), ContentContactWriter(context), callPlacer::place, screensScope, FavouriteShortcuts(context)) }

  private val callLog by lazy {
    CallLogModel(ContentCallLog(context), ContentCallLogEditor(context), callPlacer::place, Clock.systemDefaultZone(), screensScope, LedgerMarks(screeningLedger, ownRuleset))
  }

  /** The missed-call notification, read from the log. */
  val missedCalls by lazy { MissedCallsAlert(ContentMissedCalls(context), MissedNotifications(context)) { context.getSystemService(UserManager::class.java).isUserUnlocked } }

  /** The first start: whether the dialer must still ask for the role or a permission. */
  val onboarding by lazy { OnboardingModel(AndroidDeviceFacts(context), OnboardingSettings { UiDatabase(driver).uiSettingsQueries }, screensScope) }

  /** The screens outside a call, drawn by the skin in use. */
  val shellScreens by lazy {
    ShellScreens(
      dialpad,
      Skins.dialpad,
      CallLogScreens(callLog, Skins.callLog, Clock.systemDefaultZone(), missedCalls),
      search,
      Skins.search,
      ShellNotices(
        ElsewhereCalls(TelecomSystemCalls(context), callSessions.calls),
        Skins.callBanner,
        EmergencyCardModel(AndroidEmergencyFacts(context, emergencyMarks), PromoSettings { UiDatabase(driver).uiSettingsQueries }, screensScope),
        Skins.emergencyCard,
      ),
      contacts,
      Skins.contacts,
      ShellMenu(
        SettingsHooks(
          theme =
          Setting({ uiSettings.theme }) { mode ->
            uiSettings.setTheme(mode)
            lookVersion.value++
          },
          version = context.packageManager.getPackageInfo(context.packageName, 0).versionName.orEmpty(),
          screener = ::screenerName,
          nameWait =
          Setting({ nameWaitMs }) { ms ->
            nameWaitMs = ms
            uiSettings.setNameWaitMs(ms)
          },
          switches =
          CallSwitches(
            faceDown =
            Setting({ faceDownSilences }) { on ->
              uiSettings.setFaceDownSilences(on)
              faceDownSilences = on
            },
            oneRing =
            Setting({ oneRingHeld }) { on ->
              uiSettings.setOneRing(on)
              oneRingHeld = on
            },
            autoRedial =
            Setting({ autoRedials }) { on ->
              uiSettings.setAutoRedial(on)
              autoRedials = on
            },
          ),
          speedDials = { speedDials },
          setSpeedDial = { key, number ->
            uiSettings.setSpeedDial(key, number)
            speedDials = uiSettings.speedDials
          },
          rules =
          rulesRefreshed
            .onStart { emit(Unit) }
            .map {
              when {
                ownRuleset.own() -> RulesOrigin.OWN
                ownRuleset.groups() != null -> RulesOrigin.TAKEN
                else -> RulesOrigin.NONE
              }
            }.flowOn(Dispatchers.IO),
        ),
        FilterScreens(
          ownRuleset,
          screeningLedger,
          filterPause,
          filterRules,
          rejections::seen,
          GroupCalls(ContentCallLog(context), filterRules, LedgerMarks(screeningLedger, ownRuleset))::of,
        ),
      ),
    )
  }

  /** The ruleset taken from Calls Filter, in device-protected storage. */
  val importedRuleset by lazy { ImportedRuleset(context) }

  /** When the dialer last answered each number by SMS. */
  val autoReplies by lazy { StoredAutoReplies(context) }

  /** The group's SMS to a contact the filter turned away. */
  val autoReply by lazy { AutoReply(AndroidSmsSender(context), autoReplies, TelephonyRoaming(context), System::currentTimeMillis) }

  /** The summary of the calls the filter turned away. */
  val rejections by lazy { RejectionSummary(context) }

  /** Until when the user paused the filter. */
  val filterPause by lazy { StoredPause(context) }

  /** The rules in force: the dialer's own once edited here, else Calls Filter's. */
  val ownRuleset by lazy { OwnRuleset(context, importedRuleset) { SystemMoments(context).networkCountry() ?: Locale.getDefault().country } }

  /** The filter's rules over a call: the first stage in the screening service, the second in the call path. */
  val filterRules by lazy {
    FilterRules(
      ownRuleset,
      PhoneCallers(context),
      screeningLedger,
      SystemMoments(context),
      screensFirst = { context.getSystemService(RoleManager::class.java)?.isRoleHeld(RoleManager.ROLE_CALL_SCREENING) == true },
      pause = filterPause,
      calendar = DeviceCalendarEvents(context.contentResolver),
    )
  }

  private val rulesReader = Executors.newSingleThreadExecutor()

  /** «Smart Dialer» when it screens calls; null otherwise — Android names no other holder to an app. */
  private fun screenerName(): String? =
    context.getString(R.string.app_name).takeIf { context.getSystemService(RoleManager::class.java)?.isRoleHeld(RoleManager.ROLE_CALL_SCREENING) == true }

  /** Each finished refresh of the rules, so a screen that shows them reads them again. */
  private val rulesRefreshed = MutableSharedFlow<Unit>(extraBufferCapacity = 1)

  /** Takes Calls Filter's ruleset again, off the caller's thread. */
  fun refreshRules() = rulesReader.execute {
    importedRuleset.refresh()
    ownRuleset.rebakeIfDue()
    rulesRefreshed.tryEmit(Unit)
  }

  /** «One ring»: a stranger's call held silent its first 3 s; read with the look, off the main thread. */
  @Volatile
  private var oneRingHeld = false

  /** Auto-redial of a busy or failed outgoing call; read with the look, off the main thread. */
  @Volatile
  var autoRedials = false
    private set

  /** Turning the phone face down silences a ringing call; read with the look, off the main thread. */
  @Volatile
  var faceDownSilences = false
    private set

  /** The numbers on the keys 2 to 9; read from the settings with the look, off the main thread. */
  @Volatile
  private var speedDials: Map<Char, String> = emptyMap()

  /** How long a call is held for the network's name; read from the settings with the look, off the main thread. */
  @Volatile
  private var nameWaitMs = NAME_BUDGET_MS

  /** Bumped whenever the look's settings change, so the screens read it anew. */
  val lookVersion = MutableStateFlow(0)

  /** Whether a call lives now; never starts the call path just to answer. */
  fun callsLive() = sessions.isInitialized() && callSessions.calls.value.isNotEmpty()

  private val driver by lazy {
    openDeviceDatabase(context, DATABASE_FILE).also { prepareSchemaSets(it, listOf(SchemaSet("app", UiDatabase.Schema), DiagnosticsSchema, ScreeningSchema)) }
  }

  private val uiSettings by lazy { UiSettings(UiDatabase(driver).uiSettingsQueries) }

  private val ledgerQueries by lazy { ScreeningDatabase(driver).screeningLedgerQueries }

  /** The filter's journal of decisions; written on its own thread, opening the database there. */
  val screeningLedger by lazy { SqlScreeningLedger({ ledgerQueries }, Executors.newSingleThreadExecutor()) }

  private val diagnosticsQueries by lazy { DiagnosticsDatabase(driver).diagnosticsQueries }

  /** Opens the database on its own writer thread, at the first event. */
  val diagnostics by lazy { DiagnosticsJournal({ diagnosticsQueries }, System::currentTimeMillis, Executors.newSingleThreadExecutor()) }

  /** Reads the settings and, on a new system build, the shell: call it off the main thread. */
  fun look(): Look {
    val shell = uiSettings.shell(Build.FINGERPRINT) { detectShell(GetpropProperties, Build.MANUFACTURER) }
    val skin = chooseSkin(uiSettings.skin, shell, Skins.all, Skins.default)
    uiSettings.nameWaitMs?.let { nameWaitMs = it }
    speedDials = uiSettings.speedDials
    faceDownSilences = uiSettings.faceDownSilences
    oneRingHeld = uiSettings.oneRing
    autoRedials = uiSettings.autoRedial
    Skins.showIconOf(context, skin)
    return Look(skin, uiSettings.theme)
  }

  /** The call screen in the skin and theme in use; reads the settings, so call it off the main thread. */
  fun callScreenLook(): CallScreenLook {
    val (skin, theme) = look()
    val screen = Skins.callScreen
    return object : CallScreenLook {
      @Composable
      override fun Show(state: CallScreenState, actions: CallScreenActions) {
        skin.Theme(theme.isDark(isSystemInDarkTheme())) { screen.CallScreen(state, actions) }
      }
    }
  }
}
