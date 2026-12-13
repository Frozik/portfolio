package io.github.frozik.smartdialer.app.skin

import io.github.frozik.smartdialer.core.design.skin.SystemProperties
import java.io.IOException

/** System properties through `getprop`: Android keeps its own reader hidden from apps. */
object GetpropProperties : SystemProperties {
  override fun read(name: String): String? = try {
    val process = ProcessBuilder("getprop", name).redirectErrorStream(true).start()
    process.inputStream.bufferedReader().use { it.readText().trim() }.ifEmpty { null }.also { process.waitFor() }
  } catch (unreadable: IOException) {
    null
  }
}
