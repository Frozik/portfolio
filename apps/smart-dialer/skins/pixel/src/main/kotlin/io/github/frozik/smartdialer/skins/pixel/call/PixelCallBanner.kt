package io.github.frozik.smartdialer.skins.pixel.call

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.call.presentation.CallBannerSkin
import io.github.frozik.smartdialer.skins.pixel.R

/** A tonal strip the width of the search bar: the call's icon, what it is, and a chevron to it. */
object PixelCallBanner : CallBannerSkin {
  @Composable
  override fun Elsewhere(onOpen: () -> Unit, modifier: Modifier) {
    val open = stringResource(R.string.pixel_elsewhere_open)
    Row(
      modifier
        .padding(horizontal = 12.dp)
        .padding(top = 8.dp)
        .fillMaxWidth()
        .heightIn(min = 56.dp)
        .clip(RoundedCornerShape(16.dp))
        .background(MaterialTheme.colorScheme.surfaceContainerHigh)
        .clickable(onClickLabel = open, onClick = onOpen)
        .semantics { liveRegion = LiveRegionMode.Polite }
        .testTag("shell.elsewhere")
        .padding(horizontal = 16.dp, vertical = 8.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Icon(painterResource(R.drawable.pixel_phone_in_talk), contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
      Spacer(Modifier.width(16.dp))
      Text(stringResource(R.string.pixel_elsewhere), style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurface, modifier = Modifier.weight(1f))
      Icon(painterResource(R.drawable.pixel_chevron_right), contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
    }
  }
}
