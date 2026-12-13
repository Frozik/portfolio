package io.github.frozik.smartdialer.skins.pixel.screening

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.screening.presentation.EmergencyCardSkin
import io.github.frozik.smartdialer.feature.screening.presentation.EmergencyCardView
import io.github.frozik.smartdialer.skins.pixel.R

/** Google Phone's promo card: the emergency sign in the illustration's place, the text, a pill button, a cross. */
object PixelEmergencyCard : EmergencyCardSkin {
  @Composable
  override fun Card(card: EmergencyCardView, onAction: () -> Unit, onHide: () -> Unit, modifier: Modifier) {
    Card(
      modifier.padding(horizontal = 12.dp).padding(top = 8.dp).fillMaxWidth().testTag("promo.emergency"),
      shape = RoundedCornerShape(24.dp),
      colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerHigh),
    ) {
      Box {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp), horizontalAlignment = Alignment.CenterHorizontally) {
          Icon(painterResource(R.drawable.pixel_emergency), contentDescription = null, tint = MaterialTheme.colorScheme.error, modifier = Modifier.size(48.dp))
          Column(Modifier.fillMaxWidth().semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }) {
            Text(stringResource(R.string.pixel_emergency_card_title), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurface)
            Text(
              card.appName?.let { stringResource(R.string.pixel_emergency_card_named, it) } ?: stringResource(R.string.pixel_emergency_card_unnamed),
              style = MaterialTheme.typography.bodyMedium,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
          }
          Button(onClick = onAction, modifier = Modifier.fillMaxWidth().testTag("promo.emergency.action")) {
            val opened = card.appName?.takeIf { card.opensApp }
            Text(opened?.let { stringResource(R.string.pixel_emergency_card_open, it) } ?: stringResource(R.string.pixel_emergency_card_choose))
          }
        }
        IconButton(onClick = onHide, modifier = Modifier.align(Alignment.TopEnd).testTag("promo.emergency.hide")) {
          Icon(painterResource(R.drawable.pixel_close), contentDescription = stringResource(R.string.pixel_promo_hide), tint = MaterialTheme.colorScheme.onSurfaceVariant)
        }
      }
    }
  }
}
