package io.github.frozik.smartdialer.feature.call.presentation

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.frozik.smartdialer.feature.call.application.ElsewhereCalls

/** How a skin draws the way back to a call in the phone's own dialer: one target, no buttons. */
interface CallBannerSkin {
  @Composable
  fun Elsewhere(onOpen: () -> Unit, modifier: Modifier)
}

/** The banner, part of the layout, while a call goes on in the phone's own dialer; nothing otherwise. */
@Composable
fun ElsewhereBanner(calls: ElsewhereCalls, skin: CallBannerSkin, modifier: Modifier = Modifier) {
  val shown by remember(calls) { calls.shown() }.collectAsStateWithLifecycle(false)
  if (shown) skin.Elsewhere(onOpen = calls::open, modifier)
}
