package io.github.frozik.smartdialer.skins.pixel

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp

private val OUTER = 24.dp
private val INNER = 4.dp

/** A card's corners in a group of cards: large on the group's outside, small between its cards. */
internal fun groupShape(index: Int, last: Int) = RoundedCornerShape(
  topStart = if (index == 0) OUTER else INNER,
  topEnd = if (index == 0) OUTER else INNER,
  bottomStart = if (index == last) OUTER else INNER,
  bottomEnd = if (index == last) OUTER else INNER,
)

/** A contact's number as a found line shows it: the name, the part of it that matched, the kind of number, the number, the photo. */
internal data class ContactLine(val name: String, val nameMatch: IntRange?, val label: String?, val number: String, val photo: String? = null)

/** A contact's number found by a search or by the keys: the matched part of the name in the accent colour, the handset to call. */
@Composable
internal fun ContactRow(line: ContactLine, onCall: () -> Unit, modifier: Modifier = Modifier, onAvatar: (() -> Unit)? = null) {
  val name = line.name
  val nameMatch = line.nameMatch
  val colors = MaterialTheme.colorScheme
  val shownName =
    buildAnnotatedString {
      val match = nameMatch?.takeIf { it.last < name.length }
      if (match == null) {
        append(name)
      } else {
        append(name.substring(0, match.first))
        withStyle(SpanStyle(color = colors.primary)) { append(name.substring(match.first, match.last + 1)) }
        append(name.substring(match.last + 1))
      }
    }
  Row(
    modifier.fillMaxWidth().background(colors.surfaceContainer).clickable(onClick = onCall).testTag("contact.row").padding(horizontal = 16.dp, vertical = 12.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    LetterAvatar(name, 48.dp, photo = line.photo, modifier = onAvatar?.let { Modifier.clip(CircleShape).clickable(onClick = it).testTag("contact.avatar") } ?: Modifier)
    Spacer(Modifier.width(16.dp))
    Column(Modifier.weight(1f)) {
      Text(shownName, style = MaterialTheme.typography.titleLarge, color = colors.onSurface, maxLines = 1, overflow = TextOverflow.Ellipsis)
      Text(listOfNotNull(line.label, formatted(line.number)).joinToString(" "), style = MaterialTheme.typography.bodyLarge, color = colors.onSurfaceVariant, maxLines = 1)
    }
    Icon(
      painterResource(R.drawable.pixel_call),
      contentDescription = stringResource(R.string.pixel_log_call, name),
      tint = colors.onSurface,
      modifier = Modifier.padding(12.dp).size(24.dp),
    )
  }
}

/** A plain action under a list: an icon and its words, in the list's tonal card. */
@Composable
internal fun ListAction(icon: Int, label: String, onClick: () -> Unit, modifier: Modifier = Modifier) {
  Row(
    modifier.fillMaxWidth().clip(RoundedCornerShape(OUTER)).clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 16.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Icon(painterResource(icon), contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(horizontal = 12.dp))
    Spacer(Modifier.width(16.dp))
    Text(label, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
  }
}
