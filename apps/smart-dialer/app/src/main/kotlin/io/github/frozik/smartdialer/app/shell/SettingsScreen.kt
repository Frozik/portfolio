package io.github.frozik.smartdialer.app.shell

import android.Manifest
import android.app.role.RoleManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.provider.Settings
import android.telecom.TelecomManager
import android.telephony.TelephonyManager
import android.util.Log
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.StringRes
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.frozik.smartdialer.app.R
import io.github.frozik.smartdialer.core.design.skin.ThemeMode
import kotlinx.coroutines.flow.Flow

private const val LOG_TAG = "SmartDialerSettings"

private const val MS_PER_SECOND = 1_000L

/** What the settings change in the app itself; everything else is the phone's own screens. */
class SettingsHooks(
  val theme: Setting<ThemeMode>,
  val version: String,
  /** The name of the app that screens calls now; null for none. */
  val screener: () -> String?,
  /** Whose rules the filter judges by: read on subscribing and after each refresh, off the main thread. */
  val rules: Flow<RulesOrigin>,
  /** The switches of the calls: face down to silence, one ring, auto-redial. */
  val switches: CallSwitches,
  /** The numbers on the keys 2 to 9, and putting one on a key (blank takes it off); read off the main thread. */
  val speedDials: () -> Map<Char, String>,
  val setSpeedDial: (Char, String) -> Unit,
  /** How long a call waits for the network's name. */
  val nameWait: Setting<Long>,
)

/** The on-or-off settings of the calls. */
class CallSwitches(
  /** Whether turning the phone face down silences a ringing call. */
  val faceDown: Setting<Boolean>,
  /** Whether a stranger's call is held silent its first seconds, «one ring». */
  val oneRing: Setting<Boolean>,
  /** Whether a busy or failed outgoing call is tried again. */
  val autoRedial: Setting<Boolean>,
)

/** One of the app's own settings: read, and written. */
class Setting<T>(val read: () -> T, val write: (T) -> Unit)

private val NAME_WAITS = listOf(1_000L, 2_000L, 3_000L)

/** Whose rules the filter judges by: none yet, Calls Filter's taken, or the dialer's own. */
enum class RulesOrigin {
  NONE,
  TAKEN,
  OWN,
}

private val THEMES = listOf(ThemeMode.SYSTEM to R.string.settings_theme_system, ThemeMode.LIGHT to R.string.settings_theme_light, ThemeMode.DARK to R.string.settings_theme_dark)

/**
 * The settings, as Google Phone groups them: what the dialer keeps itself — the theme — and the
 * phone's own call settings it leads to, which only the default dialer may open.
 */
@Composable
fun SettingsScreen(hooks: SettingsHooks, onBack: () -> Unit, onAbout: () -> Unit, onSpeedDial: () -> Unit) {
  val context = LocalContext.current
  var choosingTheme by rememberSaveable { mutableStateOf(false) }
  var theme by rememberSaveable { mutableStateOf(hooks.theme.read()) }
  var nameWait by rememberSaveable { mutableStateOf(hooks.nameWait.read()) }
  var choosingWait by rememberSaveable { mutableStateOf(false) }
  val rules by hooks.rules.collectAsStateWithLifecycle(null)
  Page(R.string.settings_title, onBack) {
    item { Group(R.string.settings_filter) }
    item {
      Entry(R.string.settings_screener, hooks.screener() ?: stringResource(R.string.settings_screener_none), "settings.screener") {
        context.getSystemService(RoleManager::class.java)?.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING)?.let(context::open)
      }
    }
    item { Entry(R.string.settings_rules, rules?.let { stringResource(originLabel(it)) }, "settings.rules") {} }
    item { CalendarAccess() }
    item { SwitchRow(R.string.settings_one_ring, R.string.settings_one_ring_hint, hooks.switches.oneRing, "settings.one-ring") }
    item { Entry(R.string.settings_name_wait, stringResource(R.string.settings_name_wait_value, nameWait / MS_PER_SECOND), "settings.name-wait") { choosingWait = true } }
    item { Group(R.string.settings_general) }
    item { Entry(R.string.settings_theme, stringResource(THEMES.first { it.first == theme }.second), "settings.theme") { choosingTheme = true } }
    item { Entry(R.string.settings_speed_dial, null, "settings.speed-dial", onSpeedDial) }
    item { SwitchRow(R.string.settings_auto_redial, R.string.settings_auto_redial_hint, hooks.switches.autoRedial, "settings.auto-redial") }
    item { SwitchRow(R.string.settings_face_down, R.string.settings_face_down_hint, hooks.switches.faceDown, "settings.face-down") }
    item { Entry(R.string.settings_sounds, null, "settings.sounds") { context.open(Intent(Settings.ACTION_SOUND_SETTINGS)) } }
    item { Entry(R.string.settings_replies, null, "settings.replies") { context.open(Intent(TelecomManager.ACTION_SHOW_RESPOND_VIA_SMS_SETTINGS)) } }
    item { Group(R.string.settings_calls) }
    item { Entry(R.string.settings_blocked, null, "settings.blocked") { context.open(context.getSystemService(TelecomManager::class.java).createManageBlockedNumbersIntent()) } }
    item { Entry(R.string.settings_accounts, null, "settings.accounts") { context.open(Intent(TelecomManager.ACTION_CHANGE_PHONE_ACCOUNTS)) } }
    item { Entry(R.string.settings_voicemail, null, "settings.voicemail") { context.open(Intent(TelephonyManager.ACTION_CONFIGURE_VOICEMAIL)) } }
    item { Entry(R.string.settings_call_settings, null, "settings.calls") { context.open(Intent(TelecomManager.ACTION_SHOW_CALL_SETTINGS)) } }
    item { Entry(R.string.settings_accessibility, null, "settings.accessibility") { context.open(Intent(TelecomManager.ACTION_SHOW_CALL_ACCESSIBILITY_SETTINGS)) } }
    item { Group(R.string.settings_other) }
    item { Entry(R.string.settings_about, null, "settings.about", onAbout) }
  }
  if (choosingWait) {
    Choice(R.string.settings_name_wait, NAME_WAITS.map { it to stringResource(R.string.settings_name_wait_value, it / MS_PER_SECOND) }, nameWait, onChoose = { ms ->
      nameWait = ms
      hooks.nameWait.write(ms)
      choosingWait = false
    }, onDismiss = { choosingWait = false })
  }
  if (choosingTheme) {
    Choice(R.string.settings_theme, THEMES.map { (mode, label) -> mode to stringResource(label) }, theme, onChoose = { mode ->
      theme = mode
      hooks.theme.write(mode)
      choosingTheme = false
    }, onDismiss = { choosingTheme = false })
  }
}

private fun originLabel(origin: RulesOrigin) = when (origin) {
  RulesOrigin.NONE -> R.string.settings_rules_none
  RulesOrigin.TAKEN -> R.string.settings_rules_taken
  RulesOrigin.OWN -> R.string.settings_rules_own
}

/** The app's version, and the way back to the phone's own dialer. */
@Composable
fun AboutScreen(hooks: SettingsHooks, onBack: () -> Unit) {
  val context = LocalContext.current
  Page(R.string.settings_about, onBack) {
    item { Entry(R.string.settings_version, hooks.version, "about.version") {} }
    item {
      Entry(R.string.settings_default_apps, stringResource(R.string.settings_default_apps_hint), "about.default") {
        context.open(Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS))
      }
    }
  }
}

@Composable
private fun Page(@StringRes title: Int, onBack: () -> Unit, content: androidx.compose.foundation.lazy.LazyListScope.() -> Unit) {
  Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.surface) {
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
      Row(Modifier.fillMaxWidth().padding(4.dp), verticalAlignment = Alignment.CenterVertically) {
        IconButton(onClick = onBack, modifier = Modifier.testTag("settings.back")) {
          Icon(painterResource(R.drawable.settings_back), contentDescription = stringResource(R.string.settings_back))
        }
        Text(stringResource(title), style = MaterialTheme.typography.titleLarge)
      }
      LazyColumn(Modifier.fillMaxSize(), content = content)
    }
  }
}

@Composable
private fun Group(@StringRes title: Int) {
  Text(
    stringResource(title),
    style = MaterialTheme.typography.titleSmall,
    color = MaterialTheme.colorScheme.primary,
    modifier = Modifier.padding(start = 24.dp, top = 24.dp, bottom = 8.dp),
  )
}

@Composable
private fun Entry(@StringRes title: Int, summary: String?, tag: String, onClick: () -> Unit) {
  Column(Modifier.fillMaxWidth().clickable(onClick = onClick).testTag(tag).padding(horizontal = 24.dp, vertical = 16.dp)) {
    Text(stringResource(title), style = MaterialTheme.typography.bodyLarge)
    summary?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) }
  }
}

private fun Context.open(intent: Intent) {
  try {
    startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  } catch (none: ActivityNotFoundException) {
    Log.w(LOG_TAG, "no screen for ${intent.action}", none)
  } catch (refused: SecurityException) {
    Log.w(LOG_TAG, "the screen for ${intent.action} is closed to the dialer", refused)
  }
}

/** A choice among a few values, as radio rows in a dialog. */
@Composable
private fun <T> Choice(@StringRes title: Int, options: List<Pair<T, String>>, chosen: T, onChoose: (T) -> Unit, onDismiss: () -> Unit) {
  AlertDialog(
    onDismissRequest = onDismiss,
    title = { Text(stringResource(title)) },
    text = {
      Column {
        options.forEach { (value, label) ->
          Row(Modifier.fillMaxWidth().clickable { onChoose(value) }.padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            RadioButton(selected = chosen == value, onClick = null)
            Text(label, modifier = Modifier.padding(start = 16.dp))
          }
        }
      }
    },
    confirmButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.settings_cancel)) } },
  )
}

/** Whether groups «except during meetings» may read the phone's calendars; a tap asks for it. */
@Composable
private fun CalendarAccess() {
  val context = LocalContext.current
  var granted by remember { mutableStateOf(context.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED) }
  val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted = it }
  Entry(R.string.settings_calendars, stringResource(if (granted) R.string.settings_calendars_granted else R.string.settings_calendars_ask), "settings.calendars") {
    if (!granted) ask.launch(Manifest.permission.READ_CALENDAR)
  }
}

/** A setting that is on or off: its name, what it does, the switch. */
@Composable
private fun SwitchRow(@StringRes title: Int, @StringRes hint: Int, setting: Setting<Boolean>, tag: String) {
  var on by rememberSaveable { mutableStateOf(setting.read()) }
  Row(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
    Column(Modifier.weight(1f)) {
      Text(stringResource(title), style = MaterialTheme.typography.bodyLarge)
      Text(stringResource(hint), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
    Switch(checked = on, onCheckedChange = {
      on = it
      setting.write(it)
    }, modifier = Modifier.testTag(tag))
  }
}
