package io.github.frozik.smartdialer.app.settings

import io.github.frozik.smartdialer.core.design.skin.Shell
import io.github.frozik.smartdialer.core.design.skin.SkinChoice
import io.github.frozik.smartdialer.core.design.skin.ThemeMode

private const val SKIN = "ui.skin"
private const val THEME = "ui.theme"
private const val SHELL = "ui.shell"
private const val SHELL_BUILD = "ui.shell.build"
private const val AUTO = "auto"
private const val NAME_WAIT = "filter.name.wait.ms"
private const val SPEED_DIAL = "dialpad.speed."
private const val FACE_DOWN = "ring.face.down"
private const val ONE_RING = "filter.one.ring"
private const val REDIAL = "call.auto.redial"

/** The interface's settings in `ui_settings`, read and written by their owner, the app. */
class UiSettings(private val queries: UiSettingsQueries) {
  val skin: SkinChoice
    get() = queries.valueOf(SKIN).executeAsOneOrNull()?.takeIf { it != AUTO }?.let(SkinChoice::Fixed) ?: SkinChoice.Auto

  val theme: ThemeMode
    get() = queries.valueOf(THEME).executeAsOneOrNull()?.let { stored -> ThemeMode.entries.firstOrNull { it.name == stored } } ?: ThemeMode.SYSTEM

  fun setTheme(mode: ThemeMode) = queries.put(THEME, mode.name)

  /** How long a call is held for the network's name when a rule weighs names; null for the default. */
  val nameWaitMs: Long?
    get() = queries.valueOf(NAME_WAIT).executeAsOneOrNull()?.toLongOrNull()

  fun setNameWaitMs(ms: Long) = queries.put(NAME_WAIT, ms.toString())

  /** Turning the phone face down silences a ringing call; off unless the user turns it on. */
  val faceDownSilences: Boolean
    get() = queries.valueOf(FACE_DOWN).executeAsOneOrNull() == true.toString()

  fun setFaceDownSilences(on: Boolean) = queries.put(FACE_DOWN, on.toString())

  /** «One ring»: a stranger's call held silent its first seconds; off unless the user turns it on. */
  val oneRing: Boolean
    get() = queries.valueOf(ONE_RING).executeAsOneOrNull() == true.toString()

  fun setOneRing(on: Boolean) = queries.put(ONE_RING, on.toString())

  /** Auto-redial of a busy or failed outgoing call; off unless the user turns it on. */
  val autoRedial: Boolean
    get() = queries.valueOf(REDIAL).executeAsOneOrNull() == true.toString()

  fun setAutoRedial(on: Boolean) = queries.put(REDIAL, on.toString())

  /** The numbers on the keys 2 to 9; a key without one is left out. */
  val speedDials: Map<Char, String>
    get() = ('2'..'9').mapNotNull { key -> queries.valueOf(SPEED_DIAL + key).executeAsOneOrNull()?.takeIf { it.isNotBlank() }?.let { key to it } }.toMap()

  /** Puts a number on a key; a blank one takes it off. */
  fun setSpeedDial(key: Char, number: String) = queries.put(SPEED_DIAL + key, number)

  /**
   * The shell detected on this build of the phone's system; a system update changes the build, and
   * the shell is read anew — the shell's skin may have changed, a skin the user picked never does.
   */
  fun shell(build: String, detect: () -> Shell): Shell {
    val stored = queries.valueOf(SHELL).executeAsOneOrNull()?.let { name -> Shell.entries.firstOrNull { it.name == name } }
    if (stored != null && queries.valueOf(SHELL_BUILD).executeAsOneOrNull() == build) return stored
    val detected = detect()
    queries.transaction {
      queries.put(SHELL, detected.name)
      queries.put(SHELL_BUILD, build)
    }
    return detected
  }
}
