package io.github.frozik.smartdialer.feature.contacts.presentation

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

/** A contact in a list: what its row or its favourites cell draws. */
data class ContactRowView(val id: Long, val lookupUri: String, val name: String, val photo: String?)

data class LetterSection(val letter: String, val rows: List<ContactRowView>)

sealed interface ContactsTabState {
  data object Loading : ContactsTabState

  data object NoAccess : ContactsTabState

  data class Shown(val sections: List<LetterSection>) : ContactsTabState
}

interface ContactsTabActions {
  fun open(lookupUri: String)

  /** A new contact, in the contacts app's editor. */
  fun create()

  fun search()

  fun allowAccess()
}

/** One number of a contact, as a choice or a row of its card. */
data class NumberView(val dataId: Long, val number: String, val label: String?, val isDefault: Boolean)

/** «Which number?» before a call or a message; [forMessage] tells which it is for. */
data class NumberQuestion(val name: String, val numbers: List<NumberView>, val forMessage: Boolean, val offerAlways: Boolean)

/** The favourites strip over the call log; empty [favourites] shows only «Add». */
data class FavouritesState(val favourites: List<ContactRowView>, val question: NumberQuestion?)

interface FavouritesActions {
  fun call(favourite: ContactRowView)

  fun open(lookupUri: String)

  fun message(favourite: ContactRowView)

  fun remove(favourite: ContactRowView)

  /** Picks a contact to star, in the contacts app's picker. */
  fun add()

  fun allContacts()

  fun answer(number: NumberView, always: Boolean)

  fun dismiss()
}

/** How the last call with the contact went, as its card shows it. */
enum class LastCallShown {
  TALKED,
  MISSED,
  OUTGOING,
  REJECTED,
  BLOCKED,
}

/** [duration] is already written for the phone's language, [time] relative to now. */
data class LastCallView(val kind: LastCallShown, val incoming: Boolean, val duration: String?, val time: String, val label: String?)

data class ValueView(val value: String, val label: String?)

data class ContactCardView(
  val name: String,
  val nickname: String?,
  val organization: String?,
  val photo: String?,
  val starred: Boolean,
  val numbers: List<NumberView>,
  val emails: List<ValueView>,
  val addresses: List<ValueView>,
  val events: List<ValueView>,
  val websites: List<ValueView>,
  val note: String?,
  val accounts: List<String>,
  val lastCall: LastCallView?,
  val toVoicemail: Boolean,
  /** What other apps offer for the contact, «Message +31… · WhatsApp». */
  val appActions: List<AppActionView> = emptyList(),
)

data class AppActionView(val dataId: Long, val mimeType: String, val label: String, val app: String)

sealed interface ContactCardState {
  data object Loading : ContactCardState

  /** The contact was deleted, or its key no longer leads anywhere. */
  data object Gone : ContactCardState

  data class Shown(val card: ContactCardView, val question: NumberQuestion?) : ContactCardState
}

/** What the card's rows of data do. */
interface ContactInfoActions {
  fun call(number: String)

  fun message(number: String)

  fun email(address: String)

  fun openAddress(address: String)

  fun openWebsite(url: String)

  fun copy(text: String)

  /** The number on the keypad, to change before calling. */
  fun editBeforeCall(number: String)

  fun setDefault(number: NumberView)

  fun clearDefault()

  /** An action another app put on the contact, opened in that app. */
  fun openApp(action: AppActionView)
}

interface ContactCardActions : ContactInfoActions {
  fun back()

  fun toggleStar()

  /** The contact in the contacts app's editor. */
  fun edit()

  fun callPill()

  fun messagePill()

  fun emailPill()

  fun answer(number: NumberView, always: Boolean)

  fun dismiss()
}

/** How a skin draws the contacts tab, the favourites strip and a contact's card. */
interface ContactsSkin {
  @Composable
  fun ContactsTab(state: ContactsTabState, actions: ContactsTabActions, modifier: Modifier)

  @Composable
  fun Favourites(state: FavouritesState, actions: FavouritesActions, modifier: Modifier)

  @Composable
  fun ContactCard(state: ContactCardState, actions: ContactCardActions, modifier: Modifier)
}
