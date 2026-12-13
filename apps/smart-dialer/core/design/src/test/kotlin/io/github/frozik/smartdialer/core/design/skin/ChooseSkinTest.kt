package io.github.frozik.smartdialer.core.design.skin

import org.junit.Assert.assertEquals
import org.junit.Test

class ChooseSkinTest {
  private data class TestSkin(override val id: String, override val shells: Set<Shell>) : SkinIdentity

  private val colorOs = TestSkin("coloros", setOf(Shell.COLOR_OS))
  private val pixel = TestSkin("pixel", setOf(Shell.PIXEL))
  private val skins = listOf(colorOs, pixel)

  @Test
  fun `«Auto» takes the skin made for the phone's shell`() {
    assertEquals(pixel, chooseSkin(SkinChoice.Auto, Shell.PIXEL, skins, colorOs))
  }

  @Test
  fun `«Auto» on a shell no skin is made for falls back to the default`() {
    assertEquals(colorOs, chooseSkin(SkinChoice.Auto, Shell.ONE_UI, skins, colorOs))
  }

  @Test
  fun `a skin the user picked is stronger than the shell`() {
    assertEquals(pixel, chooseSkin(SkinChoice.Fixed("pixel"), Shell.COLOR_OS, skins, colorOs))
  }

  @Test
  fun `a picked skin this version does not have falls back to the default`() {
    assertEquals(colorOs, chooseSkin(SkinChoice.Fixed("one-ui"), Shell.PIXEL, skins, colorOs))
  }

  @Test
  fun `the theme follows the system unless the user picked light or dark`() {
    assertEquals(listOf(true, false, true), listOf(ThemeMode.SYSTEM.isDark(true), ThemeMode.LIGHT.isDark(true), ThemeMode.DARK.isDark(false)))
  }
}
