package io.github.frozik.smartdialer.architecture

import com.lemonappdev.konsist.api.Konsist
import com.lemonappdev.konsist.api.verify.assertTrue
import org.junit.Assert.assertTrue
import org.junit.Test

private const val ROOT = "io.github.frozik.smartdialer"

/** The rules of the module graph and of the layers, over the dialer's production sources. */
class ModuleGraphTest {
  private val production = Konsist.scopeFromProject().files.filter { "/src/test/" !in it.path && "/build/" !in it.path }

  private fun packageOf(path: String) = production.filter { it.packagee?.name?.startsWith(path) == true }

  @Test
  fun `the rules see the app's sources, so none passes on nothing`() {
    val expected = listOf("$ROOT.feature.call.domain", "$ROOT.feature.call.application", "$ROOT.skins.coloros", "$ROOT.core.design.skin")
    assertTrue(expected.all { name -> production.any { it.packagee?.name == name } })
  }

  @Test
  fun `a feature knows no skin, and no other feature`() {
    packageOf("$ROOT.feature").assertTrue { file ->
      val own = file.packagee?.name.orEmpty().removePrefix("$ROOT.feature.").substringBefore('.')
      file.imports.none { it.name.startsWith("$ROOT.skins") || (it.name.startsWith("$ROOT.feature.") && !it.name.startsWith("$ROOT.feature.$own.")) }
    }
  }

  @Test
  fun `a skin knows no other skin and no feature's inner layers`() {
    packageOf("$ROOT.skins").assertTrue { file ->
      val own = file.packagee?.name.orEmpty().removePrefix("$ROOT.skins.").substringBefore('.')
      file.imports.none { import ->
        (import.name.startsWith("$ROOT.skins.") && !import.name.startsWith("$ROOT.skins.$own")) ||
          (import.name.startsWith("$ROOT.feature.") && !import.name.contains(".presentation."))
      }
    }
  }

  @Test
  fun `a domain layer knows no Android, no AndroidX and no other layer`() {
    production.filter { it.packagee?.name?.contains(".domain") == true }.assertTrue { file ->
      file.imports.none { import ->
        import.name.startsWith("android.") || import.name.startsWith("androidx.") ||
          listOf(".application.", ".infrastructure.", ".presentation.").any { it in import.name }
      }
    }
  }

  @Test
  fun `an application layer knows no Android, no AndroidX, no adapters and no screens`() {
    production.filter { it.packagee?.name?.contains(".application") == true }.assertTrue { file ->
      file.imports.none { import ->
        import.name.startsWith("android.") || import.name.startsWith("androidx.") || listOf(".infrastructure.", ".presentation.").any { it in import.name }
      }
    }
  }

  @Test
  fun `only the test builds can hold a caller for the name`() {
    val holders = production.filter { file -> file.classesAndInterfacesAndObjects().any { it.name == "DebugNameHold" } }
    assertTrue(holders.isNotEmpty())
    holders.assertTrue { "/src/nameHold/" in it.path }
  }

  @Test
  fun `the core modules know no feature, no skin and not the app`() {
    packageOf("$ROOT.core").assertTrue { file ->
      file.imports.none { import -> listOf("$ROOT.feature", "$ROOT.skins", "$ROOT.app").any(import.name::startsWith) }
    }
  }
}
