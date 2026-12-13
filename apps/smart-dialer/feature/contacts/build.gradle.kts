plugins {
  id("smartdialer.android.library")
  id("smartdialer.compose")
}

android {
  namespace = "io.github.frozik.smartdialer.feature.contacts"
  buildFeatures {
    compose = true
  }
}

dependencies {
  implementation(libs.coroutines.android)
  api(libs.compose.ui)
  implementation(libs.lifecycle.runtime.compose)
  implementation(libs.activity.compose)
  testImplementation(libs.junit)
  testImplementation(libs.coroutines.test)
}
