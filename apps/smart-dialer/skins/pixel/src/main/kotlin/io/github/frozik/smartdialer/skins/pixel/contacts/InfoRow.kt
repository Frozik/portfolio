package io.github.frozik.smartdialer.skins.pixel.contacts

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactCardActions
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactCardState
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactCardView
import io.github.frozik.smartdialer.feature.contacts.presentation.LastCallShown
import io.github.frozik.smartdialer.feature.contacts.presentation.LastCallView
import io.github.frozik.smartdialer.feature.contacts.presentation.NumberView
import io.github.frozik.smartdialer.skins.pixel.LetterAvatar
import io.github.frozik.smartdialer.skins.pixel.R
import io.github.frozik.smartdialer.skins.pixel.formatted
import io.github.frozik.smartdialer.skins.pixel.groupShape

/** One row of the contact's data: a value, its kind, the icon of its kind on the first row of that kind, an action on the right. */
internal data class InfoRow(
  val icon: Int?,
  val value: String,
  val label: String?,
  val onClick: () -> Unit,
  val menu: List<Pair<Int, () -> Unit>>,
  val trailing: Pair<Int, () -> Unit>?,
  val tag: String,
)

@Composable
internal fun infoRows(card: ContactCardView, actions: ContactCardActions): List<InfoRow> {
  val defaultLabel = stringResource(R.string.pixel_contact_default)
  val numbers =
    card.numbers.mapIndexed { index, number -> numberRow(number, index == 0, card.numbers.size > 1, defaultLabel, actions) }
  val emails =
    card.emails.mapIndexed { index, email ->
      InfoRow(
        R.drawable.pixel_mail.takeIf {
          index == 0
        },
        email.value,
        email.label,
        { actions.email(email.value) },
        listOf(R.string.pixel_contact_copy to { actions.copy(email.value) }),
        null,
        "contact.email",
      )
    }
  val addresses =
    card.addresses.mapIndexed { index, address ->
      InfoRow(
        R.drawable.pixel_place.takeIf { index == 0 },
        address.value,
        address.label,
        { actions.openAddress(address.value) },
        listOf(R.string.pixel_contact_copy to { actions.copy(address.value) }),
        R.drawable.pixel_place to { actions.openAddress(address.value) },
        "contact.address",
      )
    }
  val events = card.events.mapIndexed { index, event -> InfoRow(R.drawable.pixel_event.takeIf { index == 0 }, event.value, event.label, {}, emptyList(), null, "contact.event") }
  val websites =
    card.websites.mapIndexed { index, site ->
      InfoRow(
        R.drawable.pixel_web.takeIf {
          index == 0
        },
        site.value,
        null,
        { actions.openWebsite(site.value) },
        listOf(R.string.pixel_contact_copy to { actions.copy(site.value) }),
        null,
        "contact.website",
      )
    }
  return numbers + emails + addresses + events + websites
}

private fun numberRow(number: NumberView, first: Boolean, several: Boolean, defaultLabel: String, actions: ContactCardActions): InfoRow {
  val menu =
    buildList {
      add(R.string.pixel_contact_copy to { actions.copy(number.number) })
      add(R.string.pixel_contact_edit_before_call to { actions.editBeforeCall(number.number) })
      if (several && !number.isDefault) add(R.string.pixel_contact_set_default to { actions.setDefault(number) })
      if (number.isDefault) add(R.string.pixel_contact_clear_default to { actions.clearDefault() })
    }
  return InfoRow(
    R.drawable.pixel_call.takeIf { first },
    formatted(number.number),
    listOfNotNull(number.label, defaultLabel.takeIf { number.isDefault }).joinToString(" · ").ifEmpty { null },
    { actions.call(number.number) },
    menu,
    R.drawable.pixel_message to { actions.message(number.number) },
    "contact.number",
  )
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
internal fun InfoRowView(row: InfoRow, shape: androidx.compose.ui.graphics.Shape) {
  val colors = MaterialTheme.colorScheme
  var menu by remember { mutableStateOf(false) }
  Box(Modifier.padding(bottom = 2.dp)) {
    Row(
      Modifier
        .clip(shape)
        .fillMaxWidth()
        .heightIn(min = 69.dp)
        .background(colors.surfaceContainer)
        .combinedClickable(onClick = row.onClick, onLongClick = { if (row.menu.isNotEmpty()) menu = true })
        .testTag(row.tag)
        .padding(start = 16.dp, end = 4.dp, top = 8.dp, bottom = 8.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Box(Modifier.size(40.dp), contentAlignment = Alignment.CenterStart) {
        row.icon?.let { Icon(painterResource(it), contentDescription = null, tint = colors.onSurfaceVariant) }
      }
      Column(Modifier.weight(1f)) {
        Text(row.value, style = MaterialTheme.typography.bodyLarge, color = colors.onSurface, maxLines = 3, overflow = TextOverflow.Ellipsis)
        row.label?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant) }
      }
      row.trailing?.let { (icon, action) ->
        IconButton(onClick = action, modifier = Modifier.size(48.dp)) { Icon(painterResource(icon), contentDescription = null, tint = colors.onSurface) }
      }
    }
    DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
      row.menu.forEach { (label, action) ->
        DropdownMenuItem(text = { Text(stringResource(label)) }, onClick = {
          menu = false
          action()
        })
      }
    }
  }
}

@Composable
internal fun AddNumber(actions: ContactCardActions) {
  TextButton(onClick = actions::edit, modifier = Modifier.padding(top = 16.dp)) { Text(stringResource(R.string.pixel_contact_add_number)) }
}

@Composable
internal fun LastCallRow(call: LastCallView) {
  val colors = MaterialTheme.colorScheme
  val bad = call.kind == LastCallShown.MISSED || call.kind == LastCallShown.BLOCKED
  val title =
    when (call.kind) {
      LastCallShown.TALKED -> stringResource(R.string.pixel_contact_talked, call.duration.orEmpty())
      LastCallShown.MISSED -> stringResource(R.string.pixel_kind_missed)
      LastCallShown.OUTGOING -> stringResource(R.string.pixel_kind_outgoing)
      LastCallShown.REJECTED -> stringResource(R.string.pixel_kind_rejected)
      LastCallShown.BLOCKED -> stringResource(R.string.pixel_kind_blocked)
    }
  val arrow =
    when {
      call.kind == LastCallShown.MISSED -> R.drawable.pixel_call_missed
      call.incoming -> R.drawable.pixel_call_received
      else -> R.drawable.pixel_call_made
    }
  Row(
    Modifier.fillMaxWidth().clip(
      RoundedCornerShape(24.dp),
    ).background(colors.surfaceContainer).heightIn(min = 69.dp).padding(horizontal = 16.dp, vertical = 8.dp).testTag("contact.last-call"),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Box(Modifier.size(40.dp), contentAlignment = Alignment.CenterStart) { Icon(painterResource(R.drawable.pixel_call), contentDescription = null, tint = colors.onSurfaceVariant) }
    Column(Modifier.weight(1f)) {
      Text(title, style = MaterialTheme.typography.bodyLarge, color = if (bad) colors.error else colors.onSurface)
      Row(verticalAlignment = Alignment.CenterVertically) {
        Icon(painterResource(arrow), contentDescription = null, tint = colors.onSurfaceVariant, modifier = Modifier.size(16.dp))
        call.label?.let {
          Spacer(Modifier.width(4.dp))
          Text(it, style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant)
        }
      }
    }
    Text(call.time, style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant)
  }
}
