package io.github.frozik.smartdialer.app.settings

import io.github.frozik.smartdialer.feature.screening.application.CardDismissals
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val EMERGENCY_HIDDEN = "ui.promo.dismissed.emergency"

/** Which emergency call the user hid the warning card for, in `ui_settings`. */
class PromoSettings(private val queries: () -> UiSettingsQueries) : CardDismissals {
  override suspend fun hiddenFor(): Long? = withContext(Dispatchers.IO) { queries().valueOf(EMERGENCY_HIDDEN).executeAsOneOrNull()?.toLongOrNull() }

  override suspend fun hide(markWallMs: Long) {
    withContext(Dispatchers.IO) { queries().put(EMERGENCY_HIDDEN, markWallMs.toString()) }
  }
}
