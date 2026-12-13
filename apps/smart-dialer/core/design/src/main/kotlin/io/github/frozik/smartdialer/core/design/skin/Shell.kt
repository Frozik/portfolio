package io.github.frozik.smartdialer.core.design.skin

/** The maker's Android the phone runs: what a skin looks like, whatever brand the phone is. */
enum class Shell {
  COLOR_OS,
  ONE_UI,
  HYPER_OS,
  MIUI,
  PIXEL,
  OTHER,
}

/** The system properties a shell announces itself by; read through `getprop`, Android keeps its own reader hidden. */
fun interface SystemProperties {
  fun read(name: String): String?
}

/**
 * Tells the shell by what it announces, not by the brand: a OnePlus may run Google's dialer and a
 * Xiaomi either MIUI or HyperOS. A Pixel is the Google phone that announces no other shell.
 */
fun detectShell(properties: SystemProperties, manufacturer: String): Shell {
  fun announced(name: String) = !properties.read(name).isNullOrBlank()
  return when {
    announced("ro.build.version.oplusrom") -> Shell.COLOR_OS
    announced("ro.build.version.oneui") -> Shell.ONE_UI
    announced("ro.mi.os.version.name") -> Shell.HYPER_OS
    announced("ro.miui.ui.version.name") -> Shell.MIUI
    manufacturer.equals("Google", ignoreCase = true) -> Shell.PIXEL
    else -> Shell.OTHER
  }
}
