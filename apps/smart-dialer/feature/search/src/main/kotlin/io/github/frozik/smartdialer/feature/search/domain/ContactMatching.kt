package io.github.frozik.smartdialer.feature.search.domain

/** One phone number of a contact: whom it belongs to and what kind of number it is («Mobile»); [contactUri] opens the contact's card. */
data class ContactPhone(
  val contactId: Long,
  val name: String,
  val number: String,
  val label: String?,
  val starred: Boolean,
  val photo: String? = null,
  val contactUri: String? = null,
)

/** A number found for a query, and where in the name the query matched (for the skin to stress it); null when it matched the number. */
data class ContactMatch(val phone: ContactPhone, val nameMatch: IntRange?)

private val KEY_LETTERS =
  mapOf(
    '2' to "abcабвг",
    '3' to "defдеёжз",
    '4' to "ghiийкл",
    '5' to "jklмноп",
    '6' to "mnoрсту",
    '7' to "pqrsфхцч",
    '8' to "tuvшщъы",
    '9' to "wxyzьэюя",
  )
private val LETTER_KEY = KEY_LETTERS.flatMap { (key, letters) -> letters.map { it to key } }.toMap()

/** The key a letter is on, Latin and Cyrillic alike, as Google's dialpad prints them; digits are their own key. */
fun keyOf(letter: Char): Char? = if (letter.isDigit()) letter else LETTER_KEY[letter.lowercaseChar()]

/** Where each word of the name starts: a query matches from the start of a word, as Google's search does. */
private fun wordStarts(name: String): List<Int> = name.indices.filter { index -> name[index].isLetterOrDigit() && (index == 0 || !name[index - 1].isLetterOrDigit()) }

/** What a number is written with besides its digits: a query made only of these and digits is a number. */
private const val NUMBER_MARKS = "+ -()"

private fun digitsOf(number: String) = number.filter(Char::isDigit)

/** Typed digits on the dialpad: a word of the name spelled on the keys, or digits found anywhere in the number. */
fun matchKeys(phones: List<ContactPhone>, keys: String): List<ContactMatch> {
  if (keys.isEmpty() || keys.any { !it.isDigit() }) return emptyList()
  return phones.mapNotNull { phone ->
    val start = wordStarts(phone.name).firstOrNull { start ->
      phone.name.drop(start).take(keys.length).let { word ->
        word.length == keys.length &&
          word.map(::keyOf).joinToString("") == keys
      }
    }
    when {
      start != null -> ContactMatch(phone, start until start + keys.length)
      keys in digitsOf(phone.number) -> ContactMatch(phone, null)
      else -> null
    }
  }.ordered()
}

/** Typed text in the search field: the start of a word of the name, or the digits typed found in the number. */
fun matchText(phones: List<ContactPhone>, query: String): List<ContactMatch> {
  val wanted = query.trim()
  if (wanted.isEmpty()) return emptyList()
  val digits = digitsOf(wanted)
  return phones.mapNotNull { phone ->
    val start = wordStarts(phone.name).firstOrNull { phone.name.regionMatches(it, wanted, 0, wanted.length, ignoreCase = true) }
    when {
      start != null -> ContactMatch(phone, start until start + wanted.length)
      digits.isNotEmpty() && wanted.all { it.isDigit() || it in NUMBER_MARKS } && digits in digitsOf(phone.number) -> ContactMatch(phone, null)
      else -> null
    }
  }.ordered()
}

/** Favourites first, then by name; a contact's numbers stay together. */
private fun List<ContactMatch>.ordered() = sortedWith(compareByDescending<ContactMatch> { it.phone.starred }.thenBy { it.phone.name.lowercase() }.thenBy { it.phone.contactId })
