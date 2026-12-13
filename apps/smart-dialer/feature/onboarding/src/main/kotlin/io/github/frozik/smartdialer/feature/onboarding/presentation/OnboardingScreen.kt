package io.github.frozik.smartdialer.feature.onboarding.presentation

import android.app.role.RoleManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.util.Log
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.StringRes
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import io.github.frozik.smartdialer.feature.onboarding.R
import io.github.frozik.smartdialer.feature.onboarding.application.OnboardingModel
import io.github.frozik.smartdialer.feature.onboarding.domain.OnboardingStep
import io.github.frozik.smartdialer.feature.onboarding.domain.REFUSALS_BEFORE_SETTINGS

private const val LOG_TAG = "SmartDialerOnboarding"

/** What a step's picture shows. */
enum class StepPicture {
  PHONE_APP,
  BACKGROUND,
  FULL_SCREEN,
}

/** A step as a skin lays it out: its picture, its words already in the phone's language. */
data class StepView(val picture: StepPicture, val title: String, val body: String, val primary: String, val secondary: String?)

/** How a skin draws a step of the first start. */
interface OnboardingSkin {
  @Composable
  fun Step(view: StepView, onPrimary: () -> Unit, onSecondary: () -> Unit, modifier: Modifier)
}

/** The step [step] of the first start; each step's button opens the system's own screen for it, and the model reads the outcome. */
@Composable
fun OnboardingScreen(model: OnboardingModel, step: OnboardingStep, refusals: Int, skin: OnboardingSkin, modifier: Modifier = Modifier) {
  val context = LocalContext.current
  val role = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) {
    model.roleAnswered(context.getSystemService(RoleManager::class.java).isRoleHeld(RoleManager.ROLE_DIALER))
  }
  val system = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { model.refresh() }
  val app = Uri.fromParts("package", context.packageName, null)
  fun open(intent: Intent) = try {
    system.launch(intent)
  } catch (missing: ActivityNotFoundException) {
    Log.w(LOG_TAG, "the phone has no screen for ${intent.action}", missing)
    model.putOff(step)
  }
  val toSettings = refusals >= REFUSALS_BEFORE_SETTINGS
  val view = stepView(step, toSettings)
  skin.Step(
    view,
    onPrimary = {
      when (step) {
        OnboardingStep.INTRO -> model.introSeen()

        OnboardingStep.ROLE -> role.launch(context.getSystemService(RoleManager::class.java).createRequestRoleIntent(RoleManager.ROLE_DIALER))

        OnboardingStep.ROLE_REFUSED ->
          if (toSettings) {
            open(
              Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS),
            )
          } else {
            role.launch(context.getSystemService(RoleManager::class.java).createRequestRoleIntent(RoleManager.ROLE_DIALER))
          }

        OnboardingStep.BACKGROUND -> open(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, app))

        OnboardingStep.FULL_SCREEN -> open(Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, app))
      }
    },
    onSecondary = {
      when (step) {
        OnboardingStep.INTRO, OnboardingStep.ROLE_REFUSED -> model.keepSystemDialer()
        OnboardingStep.ROLE -> Unit
        OnboardingStep.BACKGROUND, OnboardingStep.FULL_SCREEN -> model.putOff(step)
      }
    },
    modifier,
  )
}

/** The step's words in the phone's language: its title, its text, its buttons. */
@Composable
private fun stepView(step: OnboardingStep, toSettings: Boolean): StepView {
  fun words(title: Int, body: Int, primary: Int, secondary: Int?) = Words(title, body, primary, secondary)
  val words =
    when (step) {
      OnboardingStep.INTRO -> words(R.string.onboarding_intro_title, R.string.onboarding_intro_body, R.string.onboarding_continue, R.string.onboarding_keep_system)

      OnboardingStep.ROLE -> words(R.string.onboarding_role_title, R.string.onboarding_role_body, R.string.onboarding_role_choose, null)

      OnboardingStep.ROLE_REFUSED ->
        words(
          R.string.onboarding_refused_title,
          R.string.onboarding_refused_body,
          if (toSettings) R.string.onboarding_open_default_apps else R.string.onboarding_try_again,
          R.string.onboarding_keep_system,
        )

      OnboardingStep.BACKGROUND -> words(R.string.onboarding_background_title, R.string.onboarding_background_body, R.string.onboarding_allow, R.string.onboarding_not_now)

      OnboardingStep.FULL_SCREEN -> words(
        R.string.onboarding_full_screen_title,
        R.string.onboarding_full_screen_body,
        R.string.onboarding_open_settings,
        R.string.onboarding_not_now,
      )
    }
  val picture =
    when (step) {
      OnboardingStep.INTRO, OnboardingStep.ROLE, OnboardingStep.ROLE_REFUSED -> StepPicture.PHONE_APP
      OnboardingStep.BACKGROUND -> StepPicture.BACKGROUND
      OnboardingStep.FULL_SCREEN -> StepPicture.FULL_SCREEN
    }
  return StepView(picture, stringResource(words.title), stringResource(words.body), stringResource(words.primary), words.secondary?.let { stringResource(it) })
}

private data class Words(@StringRes val title: Int, @StringRes val body: Int, @StringRes val primary: Int, @StringRes val secondary: Int?)
