plugins {
  id("com.android.application")
}

android {
  compileSdk {
    version = release(AndroidLevels.COMPILE) { minorApiLevel = AndroidLevels.COMPILE_MINOR }
  }
  defaultConfig {
    minSdk = AndroidLevels.MIN
    targetSdk = AndroidLevels.TARGET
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
