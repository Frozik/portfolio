plugins {
  id("smartdialer.android.library")
}

android {
  namespace = "io.github.frozik.smartdialer.core.phone"
}

dependencies {
  implementation(libs.coroutines.android)
  testImplementation(libs.junit)
}
