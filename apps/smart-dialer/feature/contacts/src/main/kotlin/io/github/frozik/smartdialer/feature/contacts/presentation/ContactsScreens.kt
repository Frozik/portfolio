package io.github.frozik.smartdialer.feature.contacts.presentation

import android.content.Intent
import android.provider.ContactsContract
import android.text.format.DateUtils
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.frozik.smartdialer.feature.contacts.application.CardState
import io.github.frozik.smartdialer.feature.contacts.application.ContactsList
import io.github.frozik.smartdialer.feature.contacts.application.ContactsModel
import io.github.frozik.smartdialer.feature.contacts.domain.ContactCard
import io.github.frozik.smartdialer.feature.contacts.domain.ContactEntry
import io.github.frozik.smartdialer.feature.contacts.domain.ContactNumber
import io.github.frozik.smartdialer.feature.contacts.domain.LastCall
import io.github.frozik.smartdialer.feature.contacts.domain.NumberChoice
import io.github.frozik.smartdialer.feature.contacts.domain.choiceOf
import io.github.frozik.smartdialer.feature.contacts.domain.orderedNumbers
import kotlinx.coroutines.launch
import java.util.Locale

private const val SECONDS_IN_MINUTE = 60L

/** Where the contacts' screens lead out of themselves: a card, the search, all contacts, the keypad. */
data class ContactsRoutes(val openCard: (String) -> Unit, val search: () -> Unit, val allContacts: () -> Unit, val dial: (String) -> Unit, val back: () -> Unit)

private fun ContactEntry.row() = ContactRowView(id, lookupUri, name, photo)

private fun ContactNumber.view() = NumberView(dataId, number, label, isDefault)

/** The «Contacts» tab: every contact with a number, under the phone book's letters. */
@Composable
fun ContactsTab(model: ContactsModel, skin: ContactsSkin, routes: ContactsRoutes, modifier: Modifier = Modifier) {
  val list by model.list.collectAsStateWithLifecycle()
  val context = LocalContext.current
  val intents = remember(context) { ContactIntents(context) }
  val go by rememberUpdatedState(routes)
  val actions =
    remember(intents) {
      object : ContactsTabActions {
        override fun open(lookupUri: String) = go.openCard(lookupUri)

        override fun create() = intents.create()

        override fun search() = go.search()

        override fun allowAccess() = intents.appSettings()
      }
    }
  val state =
    when (val shown = list) {
      ContactsList.Loading -> ContactsTabState.Loading
      ContactsList.NoAccess -> ContactsTabState.NoAccess
      is ContactsList.Shown -> ContactsTabState.Shown(shown.sections.map { section -> LetterSection(section.letter, section.contacts.map { it.row() }) })
    }
  skin.ContactsTab(state, actions, modifier)
}

/** The favourites over the call log: a tap calls, asking which number when there are several. */
@Composable
fun FavouritesStrip(model: ContactsModel, skin: ContactsSkin, routes: ContactsRoutes, modifier: Modifier = Modifier) {
  val list by model.list.collectAsStateWithLifecycle()
  val shown = list as? ContactsList.Shown ?: return
  val context = LocalContext.current
  val intents = remember(context) { ContactIntents(context) }
  val scope = rememberCoroutineScope()
  var question by remember { mutableStateOf<NumberQuestion?>(null) }
  val go by rememberUpdatedState(routes)
  val picker = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
    result.data?.data?.let { model.addFavourite(it.toString()) }
  }
  val actions =
    remember(model, intents) {
      object : FavouritesActions {
        override fun call(favourite: ContactRowView) = choose(favourite, forMessage = false)

        override fun message(favourite: ContactRowView) = choose(favourite, forMessage = true)

        private fun choose(favourite: ContactRowView, forMessage: Boolean) {
          scope.launch {
            val (card, choice) = model.choiceFor(favourite.lookupUri) ?: return@launch
            when (choice) {
              NumberChoice.None -> go.openCard(favourite.lookupUri)
              is NumberChoice.Direct -> if (forMessage) intents.message(choice.number) else model.call(choice.number)
              is NumberChoice.Ask -> question = NumberQuestion(card.name, choice.numbers.map { it.view() }, forMessage, offerAlways = true)
            }
          }
        }

        override fun open(lookupUri: String) = go.openCard(lookupUri)

        override fun remove(favourite: ContactRowView) = model.setStarred(favourite.id, false)

        override fun add() = picker.launch(Intent(Intent.ACTION_PICK, ContactsContract.Contacts.CONTENT_URI))

        override fun allContacts() = go.allContacts()

        override fun answer(number: NumberView, always: Boolean) {
          val asked = question ?: return
          question = null
          if (always) model.setDefault(number.dataId)
          if (asked.forMessage) intents.message(number.number) else model.call(number.number)
        }

        override fun dismiss() {
          question = null
        }
      }
    }
  skin.Favourites(FavouritesState(shown.favourites.map { it.row() }, question), actions, modifier)
}

/** A contact's own card, over the screen it was opened from. */
@Composable
fun ContactCardScreen(model: ContactsModel, skin: ContactsSkin, lookupUri: String, routes: ContactsRoutes, modifier: Modifier = Modifier) {
  val scope = rememberCoroutineScope()
  val card = remember(lookupUri) { model.card(lookupUri, scope) }
  val state by card.card.collectAsStateWithLifecycle()
  val context = LocalContext.current
  val intents = remember(context) { ContactIntents(context) }
  val locale = context.resources.configuration.locales[0]
  var question by remember { mutableStateOf<NumberQuestion?>(null) }
  val go by rememberUpdatedState(routes)
  val shownCard by rememberUpdatedState((state as? CardState.Shown)?.card)
  val actions =
    remember(card, intents) {
      object : ContactCardActions {
        override fun back() = go.back()

        override fun toggleStar() = card.toggleStar()

        override fun edit() = intents.edit(lookupUri)

        override fun callPill() = pill(forMessage = false)

        override fun messagePill() = pill(forMessage = true)

        private fun pill(forMessage: Boolean) {
          val contact = shownCard ?: return
          when (val choice = choiceOf(contact.numbers)) {
            NumberChoice.None -> Unit
            is NumberChoice.Direct -> if (forMessage) intents.message(choice.number) else card.call(choice.number)
            is NumberChoice.Ask -> question = NumberQuestion(contact.name, contact.orderedNumbers().map { it.view() }, forMessage, offerAlways = true)
          }
        }

        override fun emailPill() {
          shownCard?.emails?.firstOrNull()?.let { intents.email(it.value) }
        }

        override fun call(number: String) = card.call(number)

        override fun message(number: String) = intents.message(number)

        override fun email(address: String) = intents.email(address)

        override fun openAddress(address: String) = intents.map(address)

        override fun openWebsite(url: String) = intents.web(url)

        override fun copy(text: String) = intents.copy(text)

        override fun editBeforeCall(number: String) = go.dial(number)

        override fun setDefault(number: NumberView) = card.setDefault(number.dataId)

        override fun clearDefault() = card.clearDefault()

        override fun openApp(action: AppActionView) = intents.app(action.dataId, action.mimeType)

        override fun answer(number: NumberView, always: Boolean) {
          val asked = question ?: return
          question = null
          if (always) card.setDefault(number.dataId)
          if (asked.forMessage) intents.message(number.number) else card.call(number.number)
        }

        override fun dismiss() {
          question = null
        }
      }
    }
  val shown =
    when (val current = state) {
      CardState.Loading -> ContactCardState.Loading
      CardState.Gone -> ContactCardState.Gone
      is CardState.Shown -> ContactCardState.Shown(current.card.view(current.lastCall, locale), question)
    }
  skin.ContactCard(shown, actions, modifier)
}

private fun ContactCard.view(lastCall: LastCall?, locale: Locale) = ContactCardView(
  name = name,
  nickname = nickname,
  organization = organization,
  photo = photo,
  starred = starred,
  numbers = orderedNumbers().map { it.view() },
  emails = emails.map { ValueView(it.value, it.label) },
  addresses = addresses.map { ValueView(it.value, it.label) },
  events = events.map { ValueView(it.value, it.label) },
  websites = websites.map { ValueView(it.value, it.label) },
  note = note,
  accounts = accounts.filter { it.isNotBlank() },
  lastCall = lastCall?.let {
    LastCallView(
      LastCallShown.valueOf(it.kind.name),
      it.incoming,
      durationOf(it.durationSeconds, locale),
      DateUtils.getRelativeTimeSpanString(it.atMs, System.currentTimeMillis(), DateUtils.MINUTE_IN_MILLIS).toString(),
      it.label,
    )
  },
  toVoicemail = toVoicemail,
  appActions = appActions.map { AppActionView(it.dataId, it.mimeType, it.label, it.app) },
)

/** How long a call lasted, in the phone's language: «2 min 56 s»; null for one never connected. */
internal fun durationOf(seconds: Long, locale: Locale): String? {
  if (seconds <= 0) return null
  val format = android.icu.text.MeasureFormat.getInstance(locale, android.icu.text.MeasureFormat.FormatWidth.SHORT)
  val minutes = seconds / SECONDS_IN_MINUTE
  val rest = seconds % SECONDS_IN_MINUTE
  return when {
    minutes == 0L -> format.formatMeasures(android.icu.util.Measure(rest, android.icu.util.MeasureUnit.SECOND))
    rest == 0L -> format.formatMeasures(android.icu.util.Measure(minutes, android.icu.util.MeasureUnit.MINUTE))
    else -> format.formatMeasures(android.icu.util.Measure(minutes, android.icu.util.MeasureUnit.MINUTE), android.icu.util.Measure(rest, android.icu.util.MeasureUnit.SECOND))
  }
}
