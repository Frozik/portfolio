package io.github.frozik.smartdialer.app.shell

import android.Manifest
import android.app.role.RoleManager
import android.content.pm.PackageManager
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.app.R

/**
 * «Filter only»: the user keeps the phone's own dialer, and Smart Dialer only screens the calls — by
 * number, as a screening service may; the name and everything of a dialer need the dialer role. What
 * it still lacks is offered at the top: the screening role, the contacts, the dialer role.
 */
@Composable
fun FilterOnlyScreen(screens: FilterScreens, onGroup: (String) -> Unit) {
  Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.surface) { FilterOnlyBody(screens, onGroup) }
}

@Composable
private fun FilterOnlyBody(screens: FilterScreens, onGroup: (String) -> Unit) {
  val context = LocalContext.current
  val roles = context.getSystemService(RoleManager::class.java)
  var screening by remember { mutableStateOf(roles?.isRoleHeld(RoleManager.ROLE_CALL_SCREENING) == true) }
  var contacts by remember { mutableStateOf(context.checkSelfPermission(Manifest.permission.READ_CONTACTS) == PackageManager.PERMISSION_GRANTED) }
  val askScreening = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { screening = roles?.isRoleHeld(RoleManager.ROLE_CALL_SCREENING) == true }
  val askContacts = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { contacts = it }
  val askDialer = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) {}
  Column(Modifier.fillMaxSize().statusBarsPadding().testTag("filter-only")) {
    Column(Modifier.padding(horizontal = 24.dp, vertical = 16.dp)) {
      Text(stringResource(R.string.filter_only_title), style = MaterialTheme.typography.titleLarge)
      Text(
        stringResource(if (screening) R.string.filter_only_screening else R.string.filter_only_not_screening),
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.padding(top = 4.dp),
      )
      FlowRow(Modifier.padding(top = 8.dp)) {
        if (!screening) {
          FilledTonalButton(onClick = {
            roles?.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING)?.let(askScreening::launch)
          }, modifier = Modifier.padding(end = 8.dp).testTag("filter-only.screen")) {
            Text(stringResource(R.string.filter_only_screen))
          }
        }
        if (!contacts) {
          FilledTonalButton(onClick = {
            askContacts.launch(Manifest.permission.READ_CONTACTS)
          }, modifier = Modifier.padding(end = 8.dp)) { Text(stringResource(R.string.filter_only_contacts)) }
        }
        FilledTonalButton(onClick = { roles?.createRequestRoleIntent(RoleManager.ROLE_DIALER)?.let(askDialer::launch) }, modifier = Modifier.testTag("filter-only.dialer")) {
          Text(stringResource(R.string.filter_only_dialer))
        }
      }
    }
    Column(Modifier.weight(1f)) { FilterScreen(screens, onGroup = onGroup, onBack = null) }
  }
}

/** The app without the dialer role: the filter, and a group's screen over it. */
@Composable
fun FilterOnlyShell(screens: FilterScreens) {
  var group by rememberSaveable { mutableStateOf<String?>(null) }
  val open = group
  if (open == null) {
    FilterOnlyScreen(screens) { group = it }
  } else {
    BackHandler { group = null }
    FilterGroupScreen(screens, open, onBack = { group = null })
  }
}
