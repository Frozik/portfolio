plugins {
  id("smartdialer.android.library")
  id("smartdialer.compose")
}

android {
  namespace = "io.github.frozik.smartdialer.skins.pixel"
  buildFeatures {
    compose = true
  }
}

dependencies {
  implementation(project(":core:design"))
  implementation(project(":feature:call"))
  implementation(project(":feature:dialpad"))
  implementation(project(":feature:calllog"))
  implementation(project(":feature:contacts"))
  implementation(project(":feature:onboarding"))
  implementation(project(":feature:screening"))
  implementation(project(":feature:search"))
  implementation(libs.activity.compose)
}
