package io.github.frozik.smartdialer.skins.pixel.call

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenActions
import io.github.frozik.smartdialer.feature.call.presentation.ShownCall
import io.github.frozik.smartdialer.skins.pixel.R

/** An outgoing call waiting for a SIM: the SIMs as tonal plates; ✕ gives the call up. */
@Composable
internal fun SimChoice(call: ShownCall, sims: List<String>, actions: CallScreenActions) {
  Column(
    Modifier
      .fillMaxWidth()
      .clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
      .background(MaterialTheme.colorScheme.surfaceContainer)
      .navigationBarsPadding()
      .padding(16.dp),
  ) {
    SheetHeader(stringResource(R.string.pixel_call_choose_sim)) { actions.hangUp(call.id) }
    sims.forEachIndexed { index, sim ->
      Text(
        sim,
        style = MaterialTheme.typography.titleMedium,
        modifier =
        Modifier
          .fillMaxWidth()
          .padding(vertical = 4.dp)
          .clip(RoundedCornerShape(24.dp))
          .background(MaterialTheme.colorScheme.surfaceContainerLowest)
          .clickable { actions.chooseSim(call.id, index) }
          .testTag("call.sim.$index")
          .padding(horizontal = 20.dp, vertical = 18.dp),
      )
    }
  }
}
