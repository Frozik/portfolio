package io.github.frozik.smartdialer.app

import app.cash.sqldelight.driver.jdbc.sqlite.JdbcSqliteDriver
import io.github.frozik.smartdialer.app.settings.UiDatabase
import io.github.frozik.smartdialer.app.settings.UiSettings
import io.github.frozik.smartdialer.core.design.skin.Shell
import io.github.frozik.smartdialer.core.design.skin.SkinChoice
import io.github.frozik.smartdialer.core.design.skin.ThemeMode
import org.junit.Assert.assertEquals
import org.junit.Test

class UiSettingsTest {
  private val database = UiDatabase(JdbcSqliteDriver(JdbcSqliteDriver.IN_MEMORY).also(UiDatabase.Schema::create))
  private val settings = UiSettings(database.uiSettingsQueries)

  @Test
  fun `nothing picked means the shell's own skin and the system's theme`() {
    assertEquals(SkinChoice.Auto, settings.skin)
    assertEquals(ThemeMode.SYSTEM, settings.theme)
  }

  @Test
  fun `the shell is read once per system build`() {
    var reads = 0
    val detect = {
      reads++
      Shell.COLOR_OS
    }
    settings.shell("build-1", detect)
    settings.shell("build-1", detect)
    assertEquals(1, reads)
  }

  @Test
  fun `a system update reads the shell anew`() {
    settings.shell("build-1") { Shell.COLOR_OS }
    assertEquals(Shell.PIXEL, settings.shell("build-2") { Shell.PIXEL })
  }

  @Test
  fun `a picked skin and theme are read back`() {
    database.uiSettingsQueries.put("ui.skin", "pixel")
    database.uiSettingsQueries.put("ui.theme", "DARK")
    assertEquals(listOf(SkinChoice.Fixed("pixel"), ThemeMode.DARK), listOf(settings.skin, settings.theme))
  }
}
