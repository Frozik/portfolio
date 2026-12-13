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
import io.github.frozik.smartdialer.feature.contacts.presentation.AppActionView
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

/** An unavailable pill: drawn, but faded and silent. */
private const val DISABLED_ALPHA = 0.38f

/** Google Contacts' card, which Google Phone opens: the photo, the name, four pills, the contact's data, the last call. */
@Composable
internal fun PixelContactCard(state: ContactCardState, actions: ContactCardActions, modifier: Modifier) {
  Surface(modifier.fillMaxSize().testTag("contact.card"), color = MaterialTheme.colorScheme.surface) {
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
      val shown = state as? ContactCardState.Shown
      TopBar(shown?.card, actions)
      when (state) {
        ContactCardState.Loading -> Unit

        ContactCardState.Gone -> Gone(actions)

        is ContactCardState.Shown -> {
          Body(state.card, actions)
          state.question?.let { NumberQuestionDialog(it, onAnswer = actions::answer, onDismiss = actions::dismiss) }
        }
      }
    }
  }
}

@Composable
private fun TopBar(card: ContactCardView?, actions: ContactCardActions) {
  Row(Modifier.fillMaxWidth().height(64.dp).padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
    IconButton(onClick = actions::back, modifier = Modifier.testTag("contact.back")) {
      Icon(painterResource(R.drawable.pixel_arrow_back), contentDescription = stringResource(R.string.pixel_log_back))
    }
    Spacer(Modifier.weight(1f))
    if (card != null) {
      val starred = card.starred
      IconButton(
        onClick = actions::toggleStar,
        modifier = Modifier.clip(CircleShape).background(if (starred) MaterialTheme.colorScheme.secondaryContainer else MaterialTheme.colorScheme.surface).testTag("contact.star"),
      ) {
        Icon(
          painterResource(if (starred) R.drawable.pixel_star else R.drawable.pixel_star_border),
          contentDescription = stringResource(if (starred) R.string.pixel_contact_unstar else R.string.pixel_contact_star),
        )
      }
      IconButton(onClick = actions::edit, modifier = Modifier.testTag("contact.edit")) {
        Icon(painterResource(R.drawable.pixel_edit), contentDescription = stringResource(R.string.pixel_contact_edit))
      }
    }
  }
}

@Composable
private fun Gone(actions: ContactCardActions) {
  Column(Modifier.fillMaxSize().padding(32.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
    Text(stringResource(R.string.pixel_contact_gone), style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
    Spacer(Modifier.height(16.dp))
    TextButton(onClick = actions::back) { Text(stringResource(R.string.pixel_log_back)) }
  }
}

@Composable
private fun Body(card: ContactCardView, actions: ContactCardActions) {
  val rows = infoRows(card, actions)
  LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 24.dp)) {
    item { Header(card) }
    item { Pills(card, actions) }
    if (rows.isNotEmpty()) {
      item { BlockTitle(R.string.pixel_contact_info) }
      rows.forEachIndexed { index, row -> item(key = row.tag + index) { InfoRowView(row, groupShape(index, rows.lastIndex)) } }
    } else {
      item { AddNumber(actions) }
    }
    card.note?.let { note ->
      item { BlockTitle(R.string.pixel_contact_notes) }
      item {
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(MaterialTheme.colorScheme.surfaceContainer).padding(16.dp)) {
          Icon(painterResource(R.drawable.pixel_note), contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
          Spacer(Modifier.width(16.dp))
          Text(note, style = MaterialTheme.typography.bodyLarge)
        }
      }
    }
    if (card.appActions.isNotEmpty()) {
      item { BlockTitle(R.string.pixel_contact_apps) }
      card.appActions.forEachIndexed { index, action -> item(key = "app-${action.dataId}") { AppActionRow(action, groupShape(index, card.appActions.lastIndex), actions) } }
    }
    card.lastCall?.let { lastCall ->
      item { BlockTitle(R.string.pixel_contact_last_call) }
      item { LastCallRow(lastCall) }
    }
    if (card.toVoicemail) {
      item {
        Text(
          stringResource(R.string.pixel_contact_to_voicemail),
          style = MaterialTheme.typography.bodyMedium,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          modifier = Modifier.padding(start = 16.dp, top = 16.dp),
        )
      }
    }
    if (card.accounts.isNotEmpty()) {
      item {
        Text(
          stringResource(R.string.pixel_contact_from, card.accounts.joinToString(", ")),
          style = MaterialTheme.typography.bodyMedium,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          modifier = Modifier.padding(start = 16.dp, top = 24.dp),
        )
      }
    }
  }
}

@Composable
private fun Header(card: ContactCardView) {
  Column(Modifier.fillMaxWidth().padding(top = 16.dp, bottom = 16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
    LetterAvatar(card.name, 182.dp, photo = card.photo)
    Spacer(Modifier.height(24.dp))
    Text(card.name, style = MaterialTheme.typography.displaySmall, textAlign = TextAlign.Center, modifier = Modifier.testTag("contact.name"))
    listOfNotNull(card.nickname, card.organization).forEach {
      Text(it, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center)
    }
  }
}

@Composable
private fun Pills(card: ContactCardView, actions: ContactCardActions) {
  val hasNumber = card.numbers.isNotEmpty()
  Row(Modifier.fillMaxWidth().padding(vertical = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
    Pill(PillLook(R.drawable.pixel_call, R.string.pixel_contact_call, "contact.pill.call"), hasNumber, actions::callPill, Modifier.weight(1f))
    Pill(PillLook(R.drawable.pixel_message, R.string.pixel_contact_message, "contact.pill.message"), hasNumber, actions::messagePill, Modifier.weight(1f))
    Pill(PillLook(R.drawable.pixel_videocam, R.string.pixel_contact_video, "contact.pill.video"), false, {}, Modifier.weight(1f))
    Pill(PillLook(R.drawable.pixel_mail, R.string.pixel_contact_email, "contact.pill.email"), card.emails.isNotEmpty(), actions::emailPill, Modifier.weight(1f))
  }
}

/** A pill's look: its icon, its words and its test tag. */
private data class PillLook(val icon: Int, val label: Int, val tag: String)

@Composable
private fun Pill(look: PillLook, enabled: Boolean, onClick: () -> Unit, modifier: Modifier) {
  val (icon, label, tag) = look
  val colors = MaterialTheme.colorScheme
  Column(
    modifier
      .alpha(if (enabled) 1f else DISABLED_ALPHA)
      .clip(RoundedCornerShape(28.dp))
      .background(colors.secondaryContainer)
      .combinedClickable(enabled = enabled, onClick = onClick)
      .padding(vertical = 10.dp)
      .testTag(tag),
    horizontalAlignment = Alignment.CenterHorizontally,
  ) {
    Icon(painterResource(icon), contentDescription = null, tint = colors.onSecondaryContainer)
    Spacer(Modifier.height(4.dp))
    Text(stringResource(label), style = MaterialTheme.typography.labelMedium, color = colors.onSecondaryContainer, maxLines = 1)
  }
}

@Composable
internal fun BlockTitle(label: Int) {
  Text(
    stringResource(label),
    style = MaterialTheme.typography.titleSmall,
    color = MaterialTheme.colorScheme.onSurface,
    modifier = Modifier.padding(start = 16.dp, top = 24.dp, bottom = 8.dp),
  )
}

/** «Message +31… · WhatsApp»: another app's action on the contact, opened in that app. */
@Composable
private fun AppActionRow(action: AppActionView, shape: androidx.compose.ui.graphics.Shape, actions: ContactCardActions) {
  Column(
    Modifier.padding(bottom = 2.dp).clip(shape).fillMaxWidth().background(MaterialTheme.colorScheme.surfaceContainer)
      .combinedClickable(onClick = { actions.openApp(action) }).testTag("contact.app").padding(horizontal = 56.dp, vertical = 12.dp),
  ) {
    Text(action.label, style = MaterialTheme.typography.bodyLarge)
    Text(action.app, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
  }
}
