package io.github.frozik.smartdialer.core.design.skin

import androidx.compose.runtime.Composable

/**
 * A skin: how the whole app looks on one maker's Android — colours of day and night, shapes,
 * sizes, the launcher icon. Behaviour is never a skin's: each screen's state and actions come
 * from its feature, and a skin only draws them.
 */
interface Skin : SkinIdentity {
  /** The `activity-alias` of the launcher icon this skin brings. */
  val launcherAlias: String

  @Composable
  fun Theme(dark: Boolean, content: @Composable () -> Unit)
}
