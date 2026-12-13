plugins {
  id("smartdialer.android.library")
  id("smartdialer.compose")
}

android {
  namespace = "io.github.frozik.smartdialer.feature.call"
  buildFeatures {
    compose = true
  }
}

dependencies {
  implementation(project(":core:diagnostics"))
  implementation(project(":core:phone"))
  implementation(libs.coroutines.android)
  api(libs.compose.ui)
  implementation(libs.compose.foundation)
  implementation(libs.activity.compose)
  implementation(libs.lifecycle.runtime.compose)
  testImplementation(libs.junit)
  testImplementation(libs.coroutines.test)
}
