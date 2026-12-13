pluginManagement {
  includeBuild("build-logic")
  repositories {
    google()
    mavenCentral()
    gradlePluginPortal()
  }
}

dependencyResolutionManagement {
  repositoriesMode = RepositoriesMode.FAIL_ON_PROJECT_REPOS
  repositories {
    google()
    mavenCentral()
  }
}

rootProject.name = "smart-dialer"

includeBuild("../../libs/call-filter-core")

include(":app")
include(":core:design")
include(":core:database")
include(":core:diagnostics")
include(":core:phone")
include(":feature:call")
include(":feature:calllog")
include(":feature:contacts")
include(":feature:dialpad")
include(":feature:onboarding")
include(":feature:screening")
include(":feature:search")
include(":skins:coloros")
include(":skins:pixel")
include(":testline")
include(":probe")
include(":architecture")
