package io.github.frozik.smartdialer.app

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.frozik.smartdialer.app.shell.DialerShell
import io.github.frozik.smartdialer.app.shell.FilterOnlyShell
import io.github.frozik.smartdialer.app.shell.ShellRequest
import io.github.frozik.smartdialer.app.shell.Tab
import io.github.frozik.smartdialer.app.skin.Skins
import io.github.frozik.smartdialer.feature.calllog.infrastructure.TO_GROUP
import io.github.frozik.smartdialer.feature.calllog.infrastructure.TO_GROUP_NUMBER
import io.github.frozik.smartdialer.feature.contacts.infrastructure.OPEN_CONTACT
import io.github.frozik.smartdialer.feature.contacts.infrastructure.OPEN_CONTACT_URI
import io.github.frozik.smartdialer.feature.onboarding.application.OnboardingState
import io.github.frozik.smartdialer.feature.onboarding.presentation.OnboardingScreen
import io.github.frozik.smartdialer.feature.screening.infrastructure.OPEN_FILTER
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** The dialer's one activity for everything but the call: the launcher entry and the target of «dial». */
class MainActivity : ComponentActivity() {
  private var request by mutableStateOf(ShellRequest())

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    val graph = (application as SmartDialerApplication).graph
    if (savedInstanceState == null) openFrom(intent)
    setContent {
      val version by graph.lookVersion.collectAsStateWithLifecycle()
      val look by produceState<Look?>(null, version) { value = withContext(Dispatchers.IO) { graph.look() } }
      val systemDark = isSystemInDarkTheme()
      look?.let { (skin, theme) ->
        skin.Theme(theme.isDark(systemDark)) {
          Box(Modifier.semantics { testTagsAsResourceId = true }) {
            val onboarding by graph.onboarding.state.collectAsStateWithLifecycle()
            when (val state = onboarding) {
              OnboardingState.Reading -> Unit

              is OnboardingState.Showing -> {
                val step = state.step
                if (step == null && state.dialer) {
                  DialerShell(graph.shellScreens, request) { handled -> request = handled(request) }
                } else if (step == null) {
                  FilterOnlyShell(graph.shellScreens.menu.filter)
                } else {
                  OnboardingScreen(graph.onboarding, step, state.refusals, Skins.onboarding)
                }
              }
            }
          }
        }
      }
    }
  }

  override fun onStart() {
    super.onStart()
    (application as SmartDialerApplication).graph.onboarding.refresh()
    (application as SmartDialerApplication).graph.refreshRules()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    openFrom(intent)
  }

  /** «Dial» opens the keypad, with the number of a `tel:` link in it; «To group…» the groups for a number. */
  private fun openFrom(intent: Intent) {
    when (intent.action) {
      OPEN_FILTER -> request = request.copy(filter = true)

      OPEN_CONTACT -> request = request.copy(contact = intent.getStringExtra(OPEN_CONTACT_URI))

      TO_GROUP -> request = request.copy(toGroup = intent.getStringExtra(TO_GROUP_NUMBER))

      Intent.ACTION_DIAL -> {
        intent.data?.takeIf { it.scheme == "tel" }?.schemeSpecificPart?.let((application as SmartDialerApplication).graph.dialpad::fill)
        request = request.copy(tab = Tab.Keypad)
      }
    }
  }
}
