plugins {
  id("org.jetbrains.kotlin.jvm")
}

kotlin {
  jvmToolchain(AndroidLevels.JAVA)
  compilerOptions {
    allWarningsAsErrors = true
  }
}
