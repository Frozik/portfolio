plugins {
  id("com.android.library")
}

android {
  compileSdk {
    version = release(AndroidLevels.COMPILE) { minorApiLevel = AndroidLevels.COMPILE_MINOR }
  }
  defaultConfig {
    minSdk = AndroidLevels.MIN
  }
  testOptions {
    unitTests.isReturnDefaultValues = false
    unitTests.isIncludeAndroidResources = true
  }
}

kotlin {
  jvmToolchain(AndroidLevels.JAVA)
  compilerOptions {
    allWarningsAsErrors = true
  }
}
