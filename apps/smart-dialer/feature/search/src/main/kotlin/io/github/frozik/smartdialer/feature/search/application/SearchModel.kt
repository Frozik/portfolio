package io.github.frozik.smartdialer.feature.search.application

import io.github.frozik.smartdialer.feature.search.domain.ContactMatch
import io.github.frozik.smartdialer.feature.search.domain.ContactPhone
import io.github.frozik.smartdialer.feature.search.domain.matchKeys
import io.github.frozik.smartdialer.feature.search.domain.matchText
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn

/** Every phone number of the contacts, read again whenever the contacts change. */
fun interface ContactsSource {
  fun phones(): Flow<List<ContactPhone>>
}

/** Hands a number to Telecom to call. */
fun interface CallNumber {
  fun place(number: String)
}

/** The contacts' numbers matched to what the user types: text in the search field, keys on the dialpad. */
class SearchModel(source: ContactsSource, private val caller: CallNumber, scope: CoroutineScope) {
  private val phones = source.phones().stateIn(scope, SharingStarted.WhileSubscribed(STOP_AFTER_MS), emptyList())
  private val typed = MutableStateFlow("")
  val query: StateFlow<String> = typed

  val results: Flow<List<ContactMatch>> = combine(phones, typed, ::matchText)

  /** The contacts the dialpad's keys spell, as the keys change. */
  fun byKeys(keys: Flow<String>): Flow<List<ContactMatch>> = combine(phones, keys, ::matchKeys)

  fun type(text: String) {
    typed.value = text
  }

  fun call(number: String) = caller.place(number)

  private companion object {
    /** The contacts stay read for a moment after the screen leaves, so a tab switch does not read them twice. */
    const val STOP_AFTER_MS = 5_000L
  }
}
