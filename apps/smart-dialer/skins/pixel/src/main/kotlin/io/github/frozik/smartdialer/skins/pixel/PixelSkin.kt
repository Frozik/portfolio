package io.github.frozik.smartdialer.skins.pixel

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import io.github.frozik.smartdialer.core.design.skin.Shell
import io.github.frozik.smartdialer.core.design.skin.Skin

/** The call buttons keep their colours whatever the wallpaper paints the rest: green takes a call, red ends one. */
data class CallColors(val take: Color, val end: Color, val onAction: Color)

internal val LocalCallColors = staticCompositionLocalOf { PixelSkin.night }

/**
 * The look of Google's Phone app, the dialer of Pixels and of many other phones: Material 3 with the
 * colours of the wallpaper, tonal surfaces with no shadows, every round thing fully round.
 */
object PixelSkin : Skin {
  override val id = "pixel"

  /** OnePlus's European builds ship Google's Phone app as their dialer, so ColorOS phones get this look too. */
  override val shells = setOf(Shell.PIXEL, Shell.COLOR_OS, Shell.OTHER)
  override val launcherAlias = "io.github.frozik.smartdialer.LauncherPixel"

  internal val night = CallColors(take = Color(0xFF5BB974), end = Color(0xFFEE675C), onAction = Color(0xFF0D0E12))
  internal val day = CallColors(take = Color(0xFF1E8E3E), end = Color(0xFFD93025), onAction = Color.White)

  @Composable
  override fun Theme(dark: Boolean, content: @Composable () -> Unit) {
    val context = LocalContext.current
    remember(context) { PhoneCountry.learn(context) }
    CompositionLocalProvider(LocalCallColors provides if (dark) night else day) {
      MaterialTheme(colorScheme = if (dark) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context), content = content)
    }
  }
}
