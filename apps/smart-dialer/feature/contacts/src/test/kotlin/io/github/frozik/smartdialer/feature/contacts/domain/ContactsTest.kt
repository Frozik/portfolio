package io.github.frozik.smartdialer.feature.contacts.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class ContactsTest {
  private fun entry(id: Long, name: String, section: String, starred: Boolean = false, pinned: Int = 0) = ContactEntry(id, "lookup/$id", name, null, starred, section, pinned)

  private fun number(id: Long, number: String, isDefault: Boolean = false) = ContactNumber(id, number, "Mobile", isDefault)

  @Test
  fun `the list is cut where the phone book's letter changes`() {
    val sections = sectionsOf(listOf(entry(1, "Anna", "A"), entry(2, "Aart", "A"), entry(3, "Борис", "Б")))

    assertEquals(listOf("A" to 2, "Б" to 1), sections.map { it.letter to it.contacts.size })
  }

  @Test
  fun `the favourites come in the user's order, the unpinned after them as the list sorts them`() {
    val contacts =
      listOf(entry(1, "Anna", "A", starred = true), entry(2, "Bram", "B", starred = true, pinned = 2), entry(3, "Clara", "C", starred = true, pinned = 1), entry(4, "Daan", "D"))

    assertEquals(listOf(3L, 2L, 1L), favouritesOf(contacts).map { it.id })
  }

  @Test
  fun `one number is called at once, several ask which, the default one goes without asking`() {
    assertEquals(NumberChoice.None, choiceOf(emptyList()))
    assertEquals(NumberChoice.Direct("0612345671"), choiceOf(listOf(number(1, "0612345671"))))
    assertEquals(NumberChoice.Direct("0612345672"), choiceOf(listOf(number(1, "0612345671"), number(2, "0612345672", isDefault = true))))
    assertEquals(2, (choiceOf(listOf(number(1, "0612345671"), number(2, "0612345672"))) as NumberChoice.Ask).numbers.size)
  }

  @Test
  fun `the same number written twice is no choice`() {
    assertEquals(NumberChoice.Direct("06 1234 5671"), choiceOf(listOf(number(1, "06 1234 5671"), number(2, "0612345671"))))
  }

  @Test
  fun `the card lists the default number first`() {
    val card =
      ContactCard(
        1, "lookup/1", "Anna", null, null, null, false,
        listOf(
          number(1, "1"),
          number(2, "2", isDefault = true),
        ),
        emptyList(), emptyList(), emptyList(), emptyList(), null, emptyList(),
      )

    assertEquals(listOf(2L, 1L), card.orderedNumbers().map { it.dataId })
  }
}
