package io.github.frozik.smartdialer.skins.pixel

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.core.design.photo.rememberContactPhoto
import kotlin.math.absoluteValue

/** Of the avatar's size: the silhouette of a caller with no name. */
private const val ICON_SHARE = 0.55f

/** Past this size the letter takes the display style: the call screen's face. */
private val LARGE = 64.dp

/** The contact's photo, or without one the first letter on one of the theme's tonal colours, the same one for the same name each time. */
@Composable
internal fun LetterAvatar(name: String?, size: Dp, modifier: Modifier = Modifier, shape: Shape = CircleShape, photo: String? = null) {
  val image = rememberContactPhoto(photo, size)
  if (image != null) {
    Image(image, contentDescription = null, contentScale = ContentScale.Crop, modifier = modifier.size(size).clip(shape))
    return
  }
  val colors = MaterialTheme.colorScheme
  val tones = listOf(
    colors.primaryContainer to colors.onPrimaryContainer,
    colors.secondaryContainer to colors.onSecondaryContainer,
    colors.tertiaryContainer to colors.onTertiaryContainer,
  )
  val (back, front) = if (name == null) colors.surfaceContainerHighest to colors.onSurfaceVariant else tones[name.hashCode().absoluteValue % tones.size]
  Box(modifier.size(size).clip(shape).background(back), contentAlignment = Alignment.Center) {
    if (name == null) {
      Icon(painterResource(R.drawable.pixel_person), contentDescription = null, tint = front, modifier = Modifier.size(size * ICON_SHARE))
    } else {
      Text(name.take(1).uppercase(), style = if (size > LARGE) MaterialTheme.typography.displayLarge else MaterialTheme.typography.titleLarge, color = front)
    }
  }
}
