package io.github.frozik.smartdialer.feature.contacts.application

import io.github.frozik.smartdialer.feature.contacts.domain.ContactCard
import io.github.frozik.smartdialer.feature.contacts.domain.ContactEntry
import io.github.frozik.smartdialer.feature.contacts.domain.ContactSection
import io.github.frozik.smartdialer.feature.contacts.domain.LastCall
import io.github.frozik.smartdialer.feature.contacts.domain.NumberChoice
import io.github.frozik.smartdialer.feature.contacts.domain.choiceOf
import io.github.frozik.smartdialer.feature.contacts.domain.favouritesOf
import io.github.frozik.smartdialer.feature.contacts.domain.sectionsOf
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

/** The phone book: every contact, a contact's card, its last call; each read again when it changes. */
interface ContactsSource {
  fun contacts(): Flow<List<ContactEntry>?>

  fun card(lookupUri: String): Flow<ContactCard?>

  fun lastCall(numbers: List<String>): Flow<LastCall?>
}

/** What the dialer changes in the phone book itself; the rest goes to the contacts app's editor. */
interface ContactWriter {
  /** Stars or unstars; a new favourite goes last in the user's order. Returns whether the phone book took it. */
  suspend fun setStarred(contactId: Long, starred: Boolean, favourites: List<ContactEntry>): Boolean

  suspend fun setDefaultNumber(dataId: Long)

  suspend fun clearDefaultNumber(contactId: Long)

  /** The contact a picker handed back, or null when it is gone. */
  suspend fun contactIdOf(pickedUri: String): Long?
}

/** The favourites under the launcher's icon of the dialer. */
fun interface ShortcutPublisher {
  fun publish(favourites: List<ContactEntry>)
}

/** Hands a number to Telecom to call. */
fun interface PlaceCall {
  fun place(number: String)
}

/** The tab's list: null while it is first read, or without access to the contacts. */
sealed interface ContactsList {
  data object Loading : ContactsList

  data object NoAccess : ContactsList

  data class Shown(val sections: List<ContactSection>, val favourites: List<ContactEntry>) : ContactsList
}

/** The contacts tab and the favourites strip, over one reading of the phone book. */
class ContactsModel(
  private val source: ContactsSource,
  private val writer: ContactWriter,
  private val placer: PlaceCall,
  private val scope: CoroutineScope,
  private val shortcuts: ShortcutPublisher = ShortcutPublisher {},
) {
  val list: StateFlow<ContactsList> =
    source.contacts().map { contacts ->
      if (contacts == null) {
        ContactsList.NoAccess
      } else {
        val favourites = favouritesOf(contacts)
        shortcuts.publish(favourites)
        ContactsList.Shown(sectionsOf(contacts), favourites)
      }
    }.stateIn(scope, SharingStarted.WhileSubscribed(STOP_AFTER_MS), ContactsList.Loading)

  private fun favourites() = (list.value as? ContactsList.Shown)?.favourites.orEmpty()

  fun call(number: String) = placer.place(number)

  fun setStarred(contactId: Long, starred: Boolean) {
    scope.launch { writer.setStarred(contactId, starred, favourites()) }
  }

  /** Stars the contact the picker handed back. */
  fun addFavourite(pickedUri: String) {
    scope.launch { writer.contactIdOf(pickedUri)?.let { writer.setStarred(it, true, favourites()) } }
  }

  /** The contact's numbers and what a tap does with them; null once the contact is gone. */
  suspend fun choiceFor(lookupUri: String): Pair<ContactCard, NumberChoice>? = source.card(lookupUri).first()?.let { it to choiceOf(it.numbers) }

  fun setDefault(dataId: Long) {
    scope.launch { writer.setDefaultNumber(dataId) }
  }

  /** The card's model: lives as long as the card is open. */
  fun card(lookupUri: String, cardScope: CoroutineScope) = ContactCardModel(lookupUri, source, writer, placer, { favourites() }, cardScope)

  private companion object {
    const val STOP_AFTER_MS = 5_000L
  }
}

/** One contact's card and its last call. */
@OptIn(ExperimentalCoroutinesApi::class)
class ContactCardModel(
  lookupUri: String,
  source: ContactsSource,
  private val writer: ContactWriter,
  private val placer: PlaceCall,
  private val favourites: () -> List<ContactEntry>,
  private val scope: CoroutineScope,
) {
  val card: StateFlow<CardState> =
    source.card(lookupUri).flatMapLatest { card ->
      if (card == null) {
        flowOf(CardState.Gone)
      } else {
        source.lastCall(card.numbers.map { it.number }).map { CardState.Shown(card, it) }
      }
    }.stateIn(scope, SharingStarted.Eagerly, CardState.Loading)

  fun call(number: String) = placer.place(number)

  fun toggleStar() {
    val shown = card.value as? CardState.Shown ?: return
    scope.launch { writer.setStarred(shown.card.id, !shown.card.starred, favourites()) }
  }

  fun setDefault(dataId: Long) {
    scope.launch { writer.setDefaultNumber(dataId) }
  }

  fun clearDefault() {
    val shown = card.value as? CardState.Shown ?: return
    scope.launch { writer.clearDefaultNumber(shown.card.id) }
  }
}

sealed interface CardState {
  data object Loading : CardState

  data object Gone : CardState

  data class Shown(val card: ContactCard, val lastCall: LastCall?) : CardState
}
