package io.github.frozik.smartdialer.feature.dialpad.presentation

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.provider.ContactsContract
import android.util.Log
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.frozik.smartdialer.feature.dialpad.application.DialpadModel
import io.github.frozik.smartdialer.feature.dialpad.domain.PAUSE
import io.github.frozik.smartdialer.feature.dialpad.domain.WAIT

private const val LOG_TAG = "SmartDialerDialpad"

/** The dialpad tab: the model's number drawn by the skin, the skin's keys sent to the model. */
@Composable
fun DialpadTab(model: DialpadModel, skin: DialpadSkin, modifier: Modifier = Modifier) {
  val dialed by model.state.collectAsStateWithLifecycle()
  val suggestions by model.suggestions.collectAsStateWithLifecycle(emptyList())
  val emergency by model.emergency.collectAsStateWithLifecycle(false)
  val deviceIds by model.deviceIds.ids.collectAsStateWithLifecycle()
  val context = LocalContext.current
  val clipboard = remember(context) { ClipboardOffer(context) }
  var dismissedAt by rememberSaveable { mutableStateOf<Long?>(null) }
  var offered by remember { mutableStateOf(false) }
  LifecycleResumeEffect(clipboard, dismissedAt) {
    offered = clipboard.offered(dismissedAt)
    val stop = clipboard.watch { offered = clipboard.offered(dismissedAt) }
    onPauseOrDispose { stop() }
  }
  val actions =
    remember(model) {
      ModelActions(model, context, paste = { clipboard.text()?.let(model::fill) }, dismissPaste = {
        dismissedAt = clipboard.stamp()
        offered = false
      })
    }
  skin.Dialpad(
    DialpadState(
      dialed.text,
      suggestions.map { KeyMatch(it.contactId, it.name, it.nameMatch, it.label, it.number, it.photo) },
      emergency,
      deviceIds,
      offered && dialed.text.isEmpty(),
    ),
    actions,
    modifier,
  )
}

private class ModelActions(private val model: DialpadModel, private val context: Context, private val paste: () -> Unit, private val dismissPaste: () -> Unit) : DialpadActions {
  override fun paste() = paste.invoke()

  override fun dismissPaste() = dismissPaste.invoke()

  override fun press(key: Char) = model.press(key)

  override fun release() = model.release()

  override fun plus() = model.plus()

  override fun speedDial(key: Char) {
    model.speedDial(key)
  }

  override fun backspace() = model.backspace()

  override fun clear() = model.clear()

  override fun call() = model.call()

  override fun callMatch(number: String) = model.call(number)

  override fun pause() = model.mark(PAUSE)

  override fun waitMark() = model.mark(WAIT)

  override fun closeDeviceIds() = model.deviceIds.close()

  override fun addContact() {
    val insert =
      Intent(Intent.ACTION_INSERT, ContactsContract.Contacts.CONTENT_URI)
        .putExtra(ContactsContract.Intents.Insert.PHONE, model.state.value.text)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      context.startActivity(insert)
    } catch (none: ActivityNotFoundException) {
      Log.w(LOG_TAG, "no contacts app takes a new contact", none)
    }
  }
}
