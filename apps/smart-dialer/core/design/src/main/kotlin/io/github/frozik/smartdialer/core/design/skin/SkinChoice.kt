package io.github.frozik.smartdialer.core.design.skin

/** What the user picked: the shell's own skin, or one by name; a pick is stronger than «Auto». */
sealed interface SkinChoice {
  data object Auto : SkinChoice

  data class Fixed(val skinId: String) : SkinChoice
}

/** Light, dark, or as the system is; «Auto» skins follow the system unless the user picked. */
enum class ThemeMode {
  LIGHT,
  DARK,
  SYSTEM,
  ;

  fun isDark(systemDark: Boolean): Boolean = when (this) {
    LIGHT -> false
    DARK -> true
    SYSTEM -> systemDark
  }
}

/**
 * The skin to draw with: the one picked, if the app has it; for «Auto», the one made for the
 * phone's shell; otherwise [fallback] — the default skin, which also draws whatever another
 * skin does not cover yet.
 */
fun <S : SkinIdentity> chooseSkin(choice: SkinChoice, shell: Shell, skins: List<S>, fallback: S): S = when (choice) {
  is SkinChoice.Fixed -> skins.firstOrNull { it.id == choice.skinId }
  SkinChoice.Auto -> skins.firstOrNull { shell in it.shells }
} ?: fallback

/** What names a skin and the shells it is the native look of. */
interface SkinIdentity {
  val id: String
  val shells: Set<Shell>
}
