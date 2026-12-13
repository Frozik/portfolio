plugins {
  `kotlin-dsl`
}

dependencies {
  implementation(libs.android.gradle.plugin)
  // AGP compiles Kotlin itself; this is the Kotlin it compiles with.
  implementation(libs.kotlin.gradle.plugin)
  implementation(libs.compose.gradle.plugin)
  implementation(libs.serialization.gradle.plugin)
  implementation(libs.sqldelight.gradle.plugin)
}
