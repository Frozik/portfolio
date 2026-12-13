plugins {
  id("smartdialer.android.library")
  id("smartdialer.compose")
  id("smartdialer.sqldelight")
}

android {
  namespace = "io.github.frozik.smartdialer.feature.screening"
  buildFeatures {
    compose = true
  }
}

sqldelight {
  databases {
    create("ScreeningDatabase") {
      packageName = "io.github.frozik.smartdialer.feature.screening.infrastructure"
    }
  }
}

dependencies {
  implementation(project(":core:database"))
  implementation(project(":core:phone"))
  implementation("io.github.frozik.callfilter:call-filter-core")
  implementation(libs.libphonenumber)
  implementation(libs.coroutines.android)
  api(libs.compose.ui)
  implementation(libs.lifecycle.runtime.compose)
  testImplementation(libs.junit)
  testImplementation(libs.coroutines.test)
  testImplementation(libs.sqldelight.sqlite.driver)
}
