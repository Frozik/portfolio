plugins {
  id("smartdialer.android.library")
  id("smartdialer.compose")
}

android {
  namespace = "io.github.frozik.smartdialer.core.design"
}

dependencies {
  api(libs.compose.ui)
  api(libs.compose.material3)
  implementation(libs.coroutines.android)
  testImplementation(libs.junit)
}
