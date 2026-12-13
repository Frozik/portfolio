package io.github.frozik.smartdialer.skins.coloros

import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import io.github.frozik.smartdialer.core.design.skin.Shell
import io.github.frozik.smartdialer.core.design.skin.Skin

/**
 * The look of OnePlus's and Oppo's own dialer. Picked only by name for now: the user's OnePlus runs
 * Google's dialer, so its shell gets the Pixel skin until this one draws the screens.
 */
object ColorOsSkin : Skin {
  override val id = "coloros"
  override val shells = emptySet<Shell>()
  override val launcherAlias = "io.github.frozik.smartdialer.LauncherColorOs"

  @Composable
  override fun Theme(dark: Boolean, content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = if (dark) ColorOsColors.night else ColorOsColors.day, content = content)
  }
}
