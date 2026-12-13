package io.github.frozik.smartdialer.skins.pixel.call

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialShapes
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.toShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenActions
import io.github.frozik.smartdialer.feature.call.presentation.CallStage
import io.github.frozik.smartdialer.feature.call.presentation.ShownCall
import io.github.frozik.smartdialer.skins.pixel.LetterAvatar
import io.github.frozik.smartdialer.skins.pixel.R
import io.github.frozik.smartdialer.skins.pixel.formatted

/** A call that waits — being dialled or held — shows its face in the scalloped «cookie» of Material's expressive shapes. */
@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
internal fun CallFace(call: ShownCall) {
  val waiting = call.stage == CallStage.DIALING || call.stage == CallStage.HELD
  val shape: Shape = if (waiting) MaterialShapes.Cookie9Sided.toShape() else CircleShape
  val face = call.face
  if (face != null) {
    Image(face, contentDescription = null, modifier = Modifier.size(160.dp).clip(shape), contentScale = ContentScale.Crop)
  } else {
    LetterAvatar(call.name, 160.dp, shape = shape)
  }
}

/** The other call behind the one in front: a tonal plate; a tap brings it back, and Telecom holds the one in front. */
@Composable
internal fun OtherCall(other: ShownCall, actions: CallScreenActions) {
  val name =
    when {
      other.conference -> stringResource(R.string.pixel_call_conference)
      else -> other.name ?: other.number?.let(::formatted) ?: stringResource(R.string.pixel_call_unknown)
    }
  Text(
    if (other.stage == CallStage.HELD) stringResource(R.string.pixel_call_other_held, name) else name,
    style = MaterialTheme.typography.titleMedium,
    color = MaterialTheme.colorScheme.onSecondaryContainer,
    modifier =
    Modifier
      .clip(CircleShape)
      .background(MaterialTheme.colorScheme.secondaryContainer)
      .clickable(enabled = other.stage == CallStage.HELD) { actions.hold(other.id, on = false) }
      .padding(horizontal = 20.dp, vertical = 10.dp),
  )
}
