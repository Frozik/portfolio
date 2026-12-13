plugins {
  id("smartdialer.android.library")
  id("smartdialer.sqldelight")
}

android {
  namespace = "io.github.frozik.smartdialer.core.diagnostics"
}

sqldelight {
  databases {
    create("DiagnosticsDatabase") {
      packageName = "io.github.frozik.smartdialer.core.diagnostics"
    }
  }
}

dependencies {
  implementation(project(":core:database"))
  testImplementation(libs.junit)
  testImplementation(libs.json)
  testImplementation(libs.sqldelight.sqlite.driver)
}
