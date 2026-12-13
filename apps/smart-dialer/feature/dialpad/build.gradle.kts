plugins {
  id("smartdialer.android.library")
  id("smartdialer.compose")
}

android {
  namespace = "io.github.frozik.smartdialer.feature.dialpad"
  buildFeatures {
    compose = true
  }
}

dependencies {
  implementation(libs.coroutines.android)
  api(libs.compose.ui)
  implementation(libs.lifecycle.runtime.compose)
  testImplementation(libs.junit)
  testImplementation(libs.coroutines.test)
}
