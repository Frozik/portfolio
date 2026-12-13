import org.jetbrains.kotlin.gradle.dsl.JvmTarget
import org.jetbrains.kotlin.gradle.dsl.KotlinVersion

plugins {
  alias(libs.plugins.kotlin.jvm)
  alias(libs.plugins.protobuf)
}

group = "io.github.frozik.callfilter"

kotlin {
  jvmToolchain(17)
  compilerOptions {
    jvmTarget = JvmTarget.JVM_17
    // Calls Filter compiles against this library with the Kotlin of its Expo toolchain (2.1), which reads metadata one
    // version ahead: 2.2, the oldest this compiler still writes, deprecated and so warned about. Until Calls Filter is gone.
    languageVersion = KotlinVersion.KOTLIN_2_2
    apiVersion = KotlinVersion.KOTLIN_2_2
    freeCompilerArgs.add("-Xsuppress-version-warnings")
    allWarningsAsErrors = true
  }
}

java {
  toolchain.languageVersion = JavaLanguageVersion.of(17)
}

sourceSets {
  main {
    // The published contract lives once, in the monorepo's proto library; the Java-lite classes are generated from it here.
    proto {
      srcDir("../proto/proto")
      include("frozik/callsfilter/**")
    }
  }
  test {
    // The scenarios Calls Filter's TypeScript wrote: this engine must give the same answers.
    resources.srcDir("fixtures")
  }
}

protobuf {
  protoc {
    artifact = libs.protoc.get().toString()
  }
  generateProtoTasks {
    all().configureEach {
      builtins {
        named("java") {
          option("lite")
        }
      }
    }
  }
}

dependencies {
  api(libs.kotlin.stdlib)
  api(libs.protobuf.javalite)
  testImplementation(libs.junit)
  testImplementation(libs.json)
  testImplementation(libs.konsist)
}
