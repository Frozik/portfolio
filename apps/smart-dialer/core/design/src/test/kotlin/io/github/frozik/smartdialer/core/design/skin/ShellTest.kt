package io.github.frozik.smartdialer.core.design.skin

import org.junit.Assert.assertEquals
import org.junit.Test

class ShellTest {
  private fun properties(vararg set: Pair<String, String>) = SystemProperties { name -> set.toMap()[name] }

  @Test
  fun `a OnePlus or an Oppo is told by the ColorOS version it announces, not by its brand`() {
    assertEquals(Shell.COLOR_OS, detectShell(properties("ro.build.version.oplusrom" to "V15.0.0"), "OnePlus"))
    assertEquals(Shell.COLOR_OS, detectShell(properties("ro.build.version.oplusrom" to "V16.0.0"), "OPPO"))
  }

  @Test
  fun `a Xiaomi is HyperOS or MIUI by what it announces`() {
    assertEquals(Shell.HYPER_OS, detectShell(properties("ro.mi.os.version.name" to "OS2.0"), "Xiaomi"))
    assertEquals(Shell.MIUI, detectShell(properties("ro.miui.ui.version.name" to "V14"), "Xiaomi"))
  }

  @Test
  fun `a Google phone that announces no other shell is a Pixel`() {
    assertEquals(Shell.PIXEL, detectShell(properties(), "Google"))
  }

  @Test
  fun `a phone announcing nothing known is some other shell`() {
    assertEquals(Shell.OTHER, detectShell(properties("ro.build.version.oplusrom" to ""), "Nothing"))
  }
}
