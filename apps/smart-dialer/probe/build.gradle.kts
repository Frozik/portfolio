plugins {
  id("smartdialer.android.application")
}

android {
  namespace = "io.github.frozik.smartdialer.probe"
  defaultConfig {
    applicationId = "io.github.frozik.smartdialer.probe"
    versionCode = 1
    versionName = "1.0"
  }

  buildTypes {
    // The probe is a measuring tool for one phone: the debuggable build lets `run-as` read its journal.
    debug {
      isMinifyEnabled = false
    }
  }
}

dependencies {
  implementation("io.github.frozik.callfilter:call-filter-core")
  testImplementation(libs.junit)
}
