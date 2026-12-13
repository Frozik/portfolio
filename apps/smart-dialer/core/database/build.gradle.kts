plugins {
  id("smartdialer.android.library")
  id("smartdialer.sqldelight")
}

android {
  namespace = "io.github.frozik.smartdialer.core.database"
}

sqldelight {
  databases {
    create("SchemaVersionsDatabase") {
      packageName = "io.github.frozik.smartdialer.core.database"
    }
  }
}

dependencies {
  api(libs.sqldelight.android.driver)
  implementation(libs.sqlite.framework)
  testImplementation(libs.junit)
  testImplementation(libs.sqldelight.sqlite.driver)
}
