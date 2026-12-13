plugins {
  id("smartdialer.android.library")
  id("smartdialer.compose")
}

android {
  namespace = "io.github.frozik.smartdialer.feature.onboarding"
  buildFeatures {
    compose = true
  }
}

dependencies {
  implementation(libs.coroutines.android)
  api(libs.compose.ui)
  implementation(libs.activity.compose)
  implementation(libs.lifecycle.runtime.compose)
  testImplementation(libs.junit)
}
