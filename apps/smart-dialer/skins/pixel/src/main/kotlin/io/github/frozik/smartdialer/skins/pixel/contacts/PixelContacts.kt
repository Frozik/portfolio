package io.github.frozik.smartdialer.skins.pixel.contacts

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactCardActions
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactCardState
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactRowView
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactsSkin
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactsTabActions
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactsTabState
import io.github.frozik.smartdialer.feature.contacts.presentation.FavouritesActions
import io.github.frozik.smartdialer.feature.contacts.presentation.FavouritesState
import io.github.frozik.smartdialer.skins.pixel.LetterAvatar
import io.github.frozik.smartdialer.skins.pixel.R
import io.github.frozik.smartdialer.skins.pixel.groupShape

/** Google Phone's contacts: the tab's lettered list, the favourites strip over the log, the contact's own card. */
object PixelContacts : ContactsSkin {
  @Composable
  override fun ContactsTab(state: ContactsTabState, actions: ContactsTabActions, modifier: Modifier) {
    when (state) {
      ContactsTabState.Loading -> Box(modifier.fillMaxSize())
      ContactsTabState.NoAccess -> NoAccess(actions, modifier)
      is ContactsTabState.Shown -> ContactList(state, actions, modifier)
    }
  }

  @Composable
  override fun Favourites(state: FavouritesState, actions: FavouritesActions, modifier: Modifier) = FavouritesRow(state, actions, modifier)

  @Composable
  override fun ContactCard(state: ContactCardState, actions: ContactCardActions, modifier: Modifier) = PixelContactCard(state, actions, modifier)
}

@Composable
private fun NoAccess(actions: ContactsTabActions, modifier: Modifier) {
  Column(modifier.fillMaxSize().padding(32.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
    Text(stringResource(R.string.pixel_contacts_no_access), style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
    Spacer(Modifier.height(16.dp))
    Button(onClick = actions::allowAccess) { Text(stringResource(R.string.pixel_contacts_allow)) }
  }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun ContactList(state: ContactsTabState.Shown, actions: ContactsTabActions, modifier: Modifier) {
  val colors = MaterialTheme.colorScheme
  LazyColumn(modifier.fillMaxSize().testTag("contacts.list"), contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp)) {
    item {
      Button(onClick = actions::create, modifier = Modifier.fillMaxWidth().height(48.dp).testTag("contacts.create")) {
        Icon(painterResource(R.drawable.pixel_person_add), contentDescription = null, modifier = Modifier.size(24.dp))
        Spacer(Modifier.width(8.dp))
        Text(stringResource(R.string.pixel_contacts_create))
      }
    }
    if (state.sections.isEmpty()) {
      item {
        Text(
          stringResource(R.string.pixel_contacts_empty),
          style = MaterialTheme.typography.titleMedium,
          color = colors.onSurfaceVariant,
          textAlign = TextAlign.Center,
          modifier = Modifier.fillMaxWidth().padding(vertical = 96.dp),
        )
      }
    }
    state.sections.forEach { section ->
      stickyHeader(key = "letter-${section.letter}") {
        Text(
          section.letter,
          style = MaterialTheme.typography.titleMedium,
          color = colors.primary,
          modifier = Modifier.fillMaxWidth().background(colors.surface).padding(start = 20.dp, top = 16.dp, bottom = 8.dp),
        )
      }
      itemsIndexed(section.rows, key = { _, row -> "contact-${row.id}" }) { index, row ->
        Row(
          Modifier
            .padding(bottom = 2.dp)
            .clip(groupShape(index, section.rows.lastIndex))
            .fillMaxWidth()
            .height(56.dp)
            .background(colors.surfaceContainer)
            .clickable { actions.open(row.lookupUri) }
            .testTag("contacts.row")
            .padding(horizontal = 16.dp),
          verticalAlignment = Alignment.CenterVertically,
        ) {
          LetterAvatar(row.name, 40.dp, photo = row.photo)
          Spacer(Modifier.width(16.dp))
          Text(row.name, style = MaterialTheme.typography.bodyLarge, color = colors.onSurface, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
      }
    }
  }
}

@Composable
private fun FavouritesRow(state: FavouritesState, actions: FavouritesActions, modifier: Modifier) {
  val colors = MaterialTheme.colorScheme
  Column(modifier.fillMaxWidth().testTag("favourites")) {
    Row(Modifier.fillMaxWidth().padding(start = 24.dp, end = 12.dp), verticalAlignment = Alignment.CenterVertically) {
      Text(stringResource(R.string.pixel_favourites), style = MaterialTheme.typography.titleMedium, color = colors.onSurface, modifier = Modifier.weight(1f))
      TextButton(onClick = actions::allContacts, modifier = Modifier.testTag("favourites.all")) { Text(stringResource(R.string.pixel_favourites_all)) }
    }
    LazyRow(contentPadding = PaddingValues(horizontal = 8.dp)) {
      items(state.favourites, key = { it.id }) { favourite -> FavouriteCell(favourite, actions) }
      item(key = "add") {
        Cell(onClick = actions::add, label = stringResource(R.string.pixel_favourites_add), modifier = Modifier.testTag("favourites.add")) {
          Box(Modifier.size(56.dp).clip(CircleShape).background(colors.surfaceContainerHighest), contentAlignment = Alignment.Center) {
            Icon(painterResource(R.drawable.pixel_person_add), contentDescription = null, tint = colors.onSurfaceVariant)
          }
        }
      }
    }
  }
  state.question?.let { NumberQuestionDialog(it, onAnswer = actions::answer, onDismiss = actions::dismiss) }
}

@Composable
private fun FavouriteCell(favourite: ContactRowView, actions: FavouritesActions) {
  var menu by remember { mutableStateOf(false) }
  Box {
    Cell(onClick = { actions.call(favourite) }, onLongClick = { menu = true }, label = favourite.name, modifier = Modifier.testTag("favourites.cell")) {
      LetterAvatar(favourite.name, 56.dp, photo = favourite.photo)
    }
    DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
      DropdownMenuItem(text = { Text(stringResource(R.string.pixel_favourites_open)) }, onClick = {
        menu = false
        actions.open(favourite.lookupUri)
      })
      DropdownMenuItem(text = { Text(stringResource(R.string.pixel_log_message)) }, onClick = {
        menu = false
        actions.message(favourite)
      })
      DropdownMenuItem(text = { Text(stringResource(R.string.pixel_favourites_remove)) }, onClick = {
        menu = false
        actions.remove(favourite)
      }, modifier = Modifier.testTag("favourites.remove"))
    }
  }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun Cell(onClick: () -> Unit, label: String, modifier: Modifier = Modifier, onLongClick: (() -> Unit)? = null, avatar: @Composable () -> Unit) {
  Column(
    modifier.width(80.dp).height(96.dp).clip(MaterialTheme.shapes.medium).combinedClickable(onClick = onClick, onLongClick = onLongClick),
    horizontalAlignment = Alignment.CenterHorizontally,
  ) {
    avatar()
    Spacer(Modifier.height(8.dp))
    Text(
      label,
      style = MaterialTheme.typography.bodySmall,
      color = MaterialTheme.colorScheme.onSurface,
      maxLines = 2,
      overflow = TextOverflow.Ellipsis,
      textAlign = TextAlign.Center,
      modifier = Modifier.padding(horizontal = 4.dp),
    )
  }
}
