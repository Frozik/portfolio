// The linters run as their own command-line tools, not as Gradle plugins: those are pinned to AGP
// and Kotlin versions and break on each upgrade of them.
val ktlint: Configuration by configurations.creating
val detekt: Configuration by configurations.creating

dependencies {
  ktlint(libs.ktlint.cli) {
    attributes { attribute(Bundling.BUNDLING_ATTRIBUTE, objects.named(Bundling.EXTERNAL)) }
  }
  detekt(libs.detekt.cli)
}

/** Every Kotlin source of the app and of the call-filter core it is built with. */
val kotlinSources = listOf("**/src/**/*.kt", "**/*.gradle.kts", "../../libs/call-filter-core/**/src/**/*.kt", "!**/build/**")

val ktlintCheck by tasks.registering(JavaExec::class) {
  group = "verification"
  description = "Checks the Kotlin sources against ktlint and .editorconfig."
  classpath = ktlint
  mainClass = "com.pinterest.ktlint.Main"
  args(kotlinSources)
}

tasks.register<JavaExec>("ktlintFormat") {
  group = "formatting"
  description = "Fixes what ktlint can fix by itself."
  classpath = ktlint
  mainClass = "com.pinterest.ktlint.Main"
  jvmArgs("--add-opens=java.base/java.lang=ALL-UNNAMED")
  args(listOf("-F") + kotlinSources)
}

val detektCheck by tasks.registering(JavaExec::class) {
  group = "verification"
  description = "Runs detekt with the rules in detekt.yml on top of its defaults."
  classpath = detekt
  mainClass = "io.gitlab.arturbosch.detekt.cli.Main"
  args("--input", ".,../../libs/call-filter-core", "--excludes", "**/build/**", "--config", "detekt.yml", "--build-upon-default-config")
}

tasks.register("kotlinCheck") {
  group = "verification"
  description = "ktlint, detekt, the architecture's rules and every JVM test of the app and of the call-filter core."
  dependsOn(ktlintCheck, detektCheck, gradle.includedBuild("call-filter-core").task(":test"))
  dependsOn(":architecture:test")
  dependsOn(subprojects.filter { it.buildFile.exists() && it.path != ":architecture" }.map { "${it.path}:testDebugUnitTest" })
}
