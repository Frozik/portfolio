plugins {
  id("smartdialer.jvm.library")
}

// The app's architecture as tests over its sources: Konsist reads them, nothing here is compiled into an APK.
dependencies {
  testImplementation(libs.junit)
  testImplementation(libs.konsist)
}

tasks.test {
  // Konsist finds the sources from the repository's root.
  inputs.files(
    fileTree(rootDir) {
      include("**/src/**/*.kt")
      exclude("**/build/**")
    },
  )
}
