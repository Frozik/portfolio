package io.github.frozik.smartdialer.app.shell

import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.app.R

/** What the menu's items lead to. */
class DrawerRoutes(val filter: () -> Unit, val settings: () -> Unit, val clearLog: () -> Unit, val about: () -> Unit)

/** The ☰ menu, as Google Phone has it: the app's name, then settings, clearing the call log, the app itself. */
@Composable
fun ShellDrawer(routes: DrawerRoutes) {
  ModalDrawerSheet {
    Text(stringResource(R.string.app_name), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Medium, modifier = Modifier.padding(28.dp))
    NavigationDrawerItem(label = { Text(stringResource(R.string.filter_title)) }, selected = false, onClick = routes.filter, modifier = Modifier.testTag("menu.filter"))
    NavigationDrawerItem(label = { Text(stringResource(R.string.settings_title)) }, selected = false, onClick = routes.settings, modifier = Modifier.testTag("menu.settings"))
    NavigationDrawerItem(label = { Text(stringResource(R.string.menu_clear_log)) }, selected = false, onClick = routes.clearLog, modifier = Modifier.testTag("menu.clear-log"))
    NavigationDrawerItem(label = { Text(stringResource(R.string.settings_about)) }, selected = false, onClick = routes.about, modifier = Modifier.testTag("menu.about"))
  }
}

/** «Clear call history?» before every row of the phone's log goes. */
@Composable
fun ClearLogDialog(onClear: () -> Unit, onDismiss: () -> Unit) {
  AlertDialog(
    onDismissRequest = onDismiss,
    title = { Text(stringResource(R.string.menu_clear_log_title)) },
    text = { Text(stringResource(R.string.menu_clear_log_text)) },
    confirmButton = {
      TextButton(onClick = onClear, modifier = Modifier.semantics { testTagsAsResourceId = true }.testTag("menu.clear-log.confirm")) {
        Text(stringResource(R.string.menu_clear_log_confirm))
      }
    },
    dismissButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.settings_cancel)) } },
  )
}
