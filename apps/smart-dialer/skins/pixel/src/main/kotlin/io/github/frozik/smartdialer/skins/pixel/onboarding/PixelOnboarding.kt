package io.github.frozik.smartdialer.skins.pixel.onboarding

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.onboarding.presentation.OnboardingSkin
import io.github.frozik.smartdialer.feature.onboarding.presentation.StepPicture
import io.github.frozik.smartdialer.feature.onboarding.presentation.StepView
import io.github.frozik.smartdialer.skins.pixel.R

/** Google Phone's «default app» screen: a picture on top, the title and the text under it, the main button at the bottom with «Not now» below. */
object PixelOnboarding : OnboardingSkin {
  @Composable
  override fun Step(view: StepView, onPrimary: () -> Unit, onSecondary: () -> Unit, modifier: Modifier) {
    Surface(modifier.fillMaxSize(), color = MaterialTheme.colorScheme.surface) {
      Column(Modifier.fillMaxSize().safeDrawingPadding().padding(horizontal = 24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()), horizontalAlignment = Alignment.CenterHorizontally) {
          Spacer(Modifier.height(48.dp))
          Picture(view.picture)
          Spacer(Modifier.height(32.dp))
          Text(view.title, style = MaterialTheme.typography.headlineSmall, color = MaterialTheme.colorScheme.onSurface, modifier = Modifier.fillMaxWidth())
          Spacer(Modifier.height(16.dp))
          Text(view.body, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.fillMaxWidth())
        }
        Button(onClick = onPrimary, modifier = Modifier.padding(top = 16.dp).height(48.dp).testTag("onboarding.primary")) { Text(view.primary) }
        view.secondary?.let { label -> TextButton(onClick = onSecondary, modifier = Modifier.testTag("onboarding.secondary")) { Text(label) } }
        Spacer(Modifier.height(16.dp))
      }
    }
  }
}

@Composable
private fun Picture(picture: StepPicture) {
  val icon =
    when (picture) {
      StepPicture.PHONE_APP -> R.drawable.pixel_call
      StepPicture.BACKGROUND -> R.drawable.pixel_history
      StepPicture.FULL_SCREEN -> R.drawable.pixel_person
    }
  Box(Modifier.size(160.dp), contentAlignment = Alignment.Center) {
    Surface(Modifier.size(160.dp), shape = MaterialTheme.shapes.extraLarge, color = MaterialTheme.colorScheme.primaryContainer) {}
    Icon(painterResource(icon), contentDescription = null, tint = MaterialTheme.colorScheme.onPrimaryContainer, modifier = Modifier.size(72.dp))
  }
}
