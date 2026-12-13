plugins {
  id("smartdialer.android.library")
  id("smartdialer.compose")
}

android {
  namespace = "io.github.frozik.smartdialer.skins.coloros"
}

dependencies {
  implementation(project(":core:design"))
}
