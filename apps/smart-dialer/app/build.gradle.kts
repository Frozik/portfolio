plugins {
  id("smartdialer.android.application")
  id("smartdialer.compose")
  id("smartdialer.sqldelight")
  id("smartdialer.serialization")
}

android {
  namespace = "io.github.frozik.smartdialer.app"
  defaultConfig {
    applicationId = "io.github.frozik.smartdialer"
    versionCode = 1
    versionName = "0.1.0"
  }
  buildTypes {
    // The APK the emulator's tests run: debug plus the e2e command channel (src/e2e), which no other build has.
    create("e2e") {
      initWith(getByName("debug"))
      matchingFallbacks += listOf("debug")
    }
  }
  buildFeatures {
    compose = true
  }
  sourceSets {
    // The test builds can hold a caller for the name (src/nameHold); release cannot.
    listOf("debug", "e2e").forEach { getByName(it).kotlin.directories += "src/nameHold/kotlin" }
  }
}

sqldelight {
  databases {
    create("UiDatabase") {
      packageName = "io.github.frozik.smartdialer.app.settings"
    }
  }
}

dependencies {
  implementation(project(":core:design"))
  implementation(project(":core:database"))
  implementation(project(":core:diagnostics"))
  implementation(project(":core:phone"))
  "e2eImplementation"("io.github.frozik.callfilter:call-filter-core")
  implementation(project(":feature:call"))
  implementation(project(":feature:calllog"))
  implementation(project(":feature:contacts"))
  implementation(project(":feature:dialpad"))
  implementation(project(":feature:onboarding"))
  implementation(project(":feature:search"))
  implementation(project(":feature:screening"))
  implementation(project(":skins:coloros"))
  implementation(project(":skins:pixel"))
  implementation(libs.activity.compose)
  implementation(libs.navigation3.runtime)
  implementation(libs.navigation3.ui)
  implementation(libs.serialization.core)
  implementation(libs.lifecycle.runtime.compose)
  implementation(libs.coroutines.android)
  testImplementation(libs.junit)
  testImplementation(libs.sqldelight.sqlite.driver)
}
