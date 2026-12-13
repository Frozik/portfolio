package io.github.frozik.smartdialer.app.shell

import android.app.Activity
import android.content.Intent
import android.provider.ContactsContract.CommonDataKinds.Phone
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.app.R
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** «Speed dial»: the keys 2 to 9 and the number each calls on a long press; a key takes one from the contacts. */
@Composable
fun SpeedDialScreen(hooks: SettingsHooks, onBack: () -> Unit) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  var revision by remember { mutableIntStateOf(0) }
  var choosing by rememberSaveable { mutableStateOf<Char?>(null) }
  val numbers by produceState(emptyMap<Char, String>(), revision) { value = withContext(Dispatchers.IO) { hooks.speedDials() } }
  val set = { key: Char, number: String ->
    scope.launch {
      withContext(Dispatchers.IO) { hooks.setSpeedDial(key, number) }
      revision++
    }
    Unit
  }
  val pick =
    rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
      val key = choosing ?: return@rememberLauncherForActivityResult
      choosing = null
      val uri = result.data?.data?.takeIf { result.resultCode == Activity.RESULT_OK } ?: return@rememberLauncherForActivityResult
      scope.launch {
        val number =
          withContext(Dispatchers.IO) { context.contentResolver.query(uri, arrayOf(Phone.NUMBER), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null } }
        number?.let { set(key, it) }
      }
    }
  FilterPage(R.string.settings_speed_dial, onBack) {
    items(('2'..'9').toList(), key = { it }) { key ->
      val number = numbers[key]
      Row(
        Modifier.fillMaxWidth().clickable {
          choosing = key
          pick.launch(Intent(Intent.ACTION_PICK, Phone.CONTENT_URI))
        }.testTag("speed-dial.key").padding(horizontal = 24.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Text(key.toString(), style = MaterialTheme.typography.headlineSmall, modifier = Modifier.width(40.dp))
        Column(Modifier.weight(1f)) {
          Text(number ?: stringResource(R.string.speed_dial_none), style = MaterialTheme.typography.bodyLarge)
        }
        if (number != null) TextButton(onClick = { set(key, "") }) { Text(stringResource(R.string.filter_member_remove)) }
      }
    }
  }
}
