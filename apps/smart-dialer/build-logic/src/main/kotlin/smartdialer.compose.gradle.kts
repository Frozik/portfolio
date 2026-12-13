import org.gradle.api.artifacts.VersionCatalogsExtension

plugins {
  id("org.jetbrains.kotlin.plugin.compose")
}

private val catalog = extensions.getByType<VersionCatalogsExtension>().named("libs")

dependencies {
  val bom = platform(catalog.findLibrary("compose-bom").get())
  "implementation"(bom)
  "testImplementation"(bom)
}
