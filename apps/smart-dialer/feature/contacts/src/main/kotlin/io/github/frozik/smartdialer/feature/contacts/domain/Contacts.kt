package io.github.frozik.smartdialer.feature.contacts.domain

/** A contact as the list shows it; [section] is the letter the phone book files it under, in the phone's language. */
data class ContactEntry(
  val id: Long,
  val lookupUri: String,
  val name: String,
  val photo: String?,
  val starred: Boolean,
  val section: String,
  /** The place in the favourites the user gave it; zero or less for none. */
  val pinned: Int = 0,
)

data class ContactSection(val letter: String, val contacts: List<ContactEntry>)

/** The list cut where the letter changes; the phone book already sorts it for the phone's language. */
fun sectionsOf(contacts: List<ContactEntry>): List<ContactSection> = contacts.fold(emptyList()) { sections, contact ->
  val last = sections.lastOrNull()
  if (last != null &&
    last.letter == contact.section
  ) {
    sections.dropLast(1) + last.copy(contacts = last.contacts + contact)
  } else {
    sections + ContactSection(contact.section, listOf(contact))
  }
}

/** The favourites in the user's order: the pinned first by their place, then the rest as the list sorts them. */
fun favouritesOf(contacts: List<ContactEntry>): List<ContactEntry> {
  val starred = contacts.filter { it.starred }
  return starred.filter { it.pinned > 0 }.sortedBy { it.pinned } + starred.filter { it.pinned <= 0 }
}

/** One phone number of a contact; [label] is its kind («Mobile») in the phone's language. */
data class ContactNumber(val dataId: Long, val number: String, val label: String?, val isDefault: Boolean)

/** A value of another kind: an e-mail, an address, a date, a website. */
data class ContactValue(val value: String, val label: String?)

/** All a contact's card shows of it. */
data class ContactCard(
  val id: Long,
  val lookupUri: String,
  val name: String,
  val nickname: String?,
  val organization: String?,
  val photo: String?,
  val starred: Boolean,
  val numbers: List<ContactNumber>,
  val emails: List<ContactValue>,
  val addresses: List<ContactValue>,
  val events: List<ContactValue>,
  val websites: List<ContactValue>,
  val note: String?,
  /** Where the contact is kept: «Google», «Device», a SIM. */
  val accounts: List<String>,
  /** The contact's ringtone, or null for the phone's. */
  val ringtone: String? = null,
  /** Calls to it go straight to voicemail. */
  val toVoicemail: Boolean = false,
  /** What other apps offer for the contact: «Message +31… on WhatsApp», «Voice call» and the like. */
  val appActions: List<AppAction> = emptyList(),
)

/** An action another app put on the contact: its data row, which that app opens, the row's words, the app's name. */
data class AppAction(val dataId: Long, val mimeType: String, val label: String, val app: String)

/** The numbers in the order the card lists them: the default first, as Google Contacts does. */
fun ContactCard.orderedNumbers() = numbers.sortedByDescending { it.isDefault }

/** What «Call» or «Message» does for a contact: one number goes at once, several ask which. */
sealed interface NumberChoice {
  data object None : NumberChoice

  data class Direct(val number: String) : NumberChoice

  data class Ask(val numbers: List<ContactNumber>) : NumberChoice
}

fun choiceOf(numbers: List<ContactNumber>): NumberChoice {
  val default = numbers.firstOrNull { it.isDefault }
  return when {
    numbers.isEmpty() -> NumberChoice.None
    default != null -> NumberChoice.Direct(default.number)
    numbers.map { it.number.filter { char -> char.isDigit() || char == '+' } }.distinct().size == 1 -> NumberChoice.Direct(numbers.first().number)
    else -> NumberChoice.Ask(numbers)
  }
}

/** How the last call with the contact went, as its card says it. */
enum class LastCallKind {
  TALKED,
  MISSED,
  OUTGOING,
  REJECTED,
  BLOCKED,
}

data class LastCall(val kind: LastCallKind, val incoming: Boolean, val durationSeconds: Long, val atMs: Long, val label: String?)
