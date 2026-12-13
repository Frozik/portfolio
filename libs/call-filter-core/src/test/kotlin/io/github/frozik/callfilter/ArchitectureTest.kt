package io.github.frozik.callfilter

import com.lemonappdev.konsist.api.Konsist
import com.lemonappdev.konsist.api.verify.assertTrue
import org.junit.Test

private const val ROOT = "io.github.frozik.callfilter"
private const val WIRE = "io.github.frozik.callsfilter.screening.wire"

/** The core's layers: a pure domain, and the generated wire classes seen only by the decoder. */
class ArchitectureTest {
  private val production = Konsist.scopeFromDirectory("libs/call-filter-core/src/main/kotlin")

  @Test
  fun `the domain knows no wire format and no other layer`() {
    production.files.filter { it.packagee?.name?.startsWith("$ROOT.domain") == true }.assertTrue { file ->
      file.imports.none { import -> import.name.startsWith(WIRE) || import.name.startsWith("$ROOT.infrastructure") || import.name.startsWith("com.google.protobuf") }
    }
  }

  @Test
  fun `only the infrastructure reads the wire classes`() {
    production.files.filter { it.packagee?.name?.startsWith("$ROOT.infrastructure") != true }.assertTrue { file ->
      file.imports.none { it.name.startsWith(WIRE) }
    }
  }
}
