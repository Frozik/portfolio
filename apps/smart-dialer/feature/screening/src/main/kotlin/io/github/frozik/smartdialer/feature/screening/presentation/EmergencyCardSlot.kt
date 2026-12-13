package io.github.frozik.smartdialer.feature.screening.presentation

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.provider.Settings
import android.util.Log
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.frozik.smartdialer.feature.screening.application.EmergencyCardModel
import io.github.frozik.smartdialer.feature.screening.domain.EmergencyCardAction

private const val LOG_TAG = "SmartDialerScreening"

/** The card as a skin draws it: the app named when it is the only one, and whether the button opens it or the system's choice. */
data class EmergencyCardView(val appName: String?, val opensApp: Boolean)

/** How a skin draws the warning card: a title and its explanation, a full-width button and a close cross. */
interface EmergencyCardSkin {
  @Composable
  fun Card(card: EmergencyCardView, onAction: () -> Unit, onHide: () -> Unit, modifier: Modifier)
}

/** The warning card while it is due; nothing otherwise. */
@Composable
fun EmergencyCardSlot(model: EmergencyCardModel, skin: EmergencyCardSkin, modifier: Modifier = Modifier) {
  val card by model.card.collectAsStateWithLifecycle(null)
  val context = LocalContext.current
  card?.let { shown ->
    skin.Card(
      EmergencyCardView(shown.appName, opensApp = shown.action is EmergencyCardAction.OpenApp),
      onAction = { context.take(shown.action) },
      onHide = { model.hide(shown) },
      modifier,
    )
  }
}

private fun Context.take(action: EmergencyCardAction) {
  val intent =
    when (action) {
      is EmergencyCardAction.OpenApp -> packageManager.getLaunchIntentForPackage(action.app.packageName)
      EmergencyCardAction.ChooseApp -> null
    } ?: Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS)
  try {
    startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  } catch (none: ActivityNotFoundException) {
    Log.w(LOG_TAG, "nothing opens the screening app or the default apps", none)
  }
}
