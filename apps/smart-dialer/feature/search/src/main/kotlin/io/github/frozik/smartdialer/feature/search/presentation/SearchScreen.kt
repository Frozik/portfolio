package io.github.frozik.smartdialer.feature.search.presentation

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.frozik.smartdialer.feature.search.application.SearchModel
import io.github.frozik.smartdialer.feature.search.domain.ContactMatch

/** A contact's number found: the name with the part that matched, the kind of number, the number. */
data class FoundContact(
  val contactId: Long,
  val name: String,
  val nameMatch: IntRange?,
  val label: String?,
  val number: String,
  val photo: String? = null,
  val contact: String? = null,
)

data class SearchState(val query: String, val found: List<FoundContact>)

interface SearchActions {
  fun type(text: String)

  fun call(number: String)

  /** The contact's card in the phone's contacts app. */
  fun openContact(contact: String)

  fun back()
}

/** How a skin draws the search: the bar on Home that opens it, and the search itself. */
interface SearchSkin {
  /** The capsule over Home and Contacts: ☰ opens the app's menu, the rest the search. */
  @Composable
  fun Bar(onOpen: () -> Unit, onMenu: () -> Unit, modifier: Modifier)

  @Composable
  fun Search(state: SearchState, actions: SearchActions, modifier: Modifier)
}

fun ContactMatch.found() = FoundContact(phone.contactId, phone.name, nameMatch, phone.label, phone.number, phone.photo, phone.contactUri)

/** The search screen over Home: the model's matches drawn by the skin. */
@Composable
fun SearchScreen(model: SearchModel, skin: SearchSkin, onBack: () -> Unit, onContact: (String) -> Unit, modifier: Modifier = Modifier) {
  val query by model.query.collectAsStateWithLifecycle()
  val results by model.results.collectAsStateWithLifecycle(emptyList())
  val back by rememberUpdatedState(onBack)
  val toContact by rememberUpdatedState(onContact)
  val actions =
    remember(model) {
      object : SearchActions {
        override fun type(text: String) = model.type(text)

        override fun call(number: String) = model.call(number)

        override fun openContact(contact: String) = toContact(contact)

        override fun back() {
          model.type("")
          back()
        }
      }
    }
  skin.Search(SearchState(query, results.map { it.found() }), actions, modifier)
}
