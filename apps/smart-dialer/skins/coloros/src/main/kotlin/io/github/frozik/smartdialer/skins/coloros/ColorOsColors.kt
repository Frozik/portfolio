package io.github.frozik.smartdialer.skins.coloros

import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Color

/** ColorOS's dialer by day and by night: a white or black page, grey cards, a blue accent and the green call button. */
internal object ColorOsColors {
  val call = Color(0xFF1DB954)
  val hangUp = Color(0xFFF2453D)

  val day =
    lightColorScheme(
      primary = Color(0xFF2B6BF3),
      onPrimary = Color.White,
      background = Color.White,
      onBackground = Color(0xE6000000),
      surface = Color.White,
      onSurface = Color(0xE6000000),
      surfaceVariant = Color(0xFFF5F5F5),
      onSurfaceVariant = Color(0x8C000000),
      surfaceContainer = Color(0xFFF5F5F5),
      outline = Color(0x1F000000),
      error = hangUp,
    )

  val night =
    darkColorScheme(
      primary = Color(0xFF5C8EFA),
      onPrimary = Color.White,
      background = Color.Black,
      onBackground = Color(0xE6FFFFFF),
      surface = Color.Black,
      onSurface = Color(0xE6FFFFFF),
      surfaceVariant = Color(0xFF1C1C1E),
      onSurfaceVariant = Color(0x8CFFFFFF),
      surfaceContainer = Color(0xFF1C1C1E),
      outline = Color(0x29FFFFFF),
      error = hangUp,
    )
}
