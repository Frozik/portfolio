package io.github.frozik.callfilter.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class NameMaskTest {
  private fun group(vararg members: Member) = Group(
    "couriers", GroupKind.CUSTOM,
    MemberSet(
      members.toList(),
    ),
    MemberSet(emptyList()), excludeMyContacts = false, action = Action.BLOCK, conditions = null, repeatWindowMinutes = 0, off = false, createdAtEpochMs = 1, autoReplyText = "",
  )

  private val stranger = Caller("31850000001", "NL", NumberType.MOBILE, contact = null)

  @Test
  fun `a name mask takes a caller by the network's name, whatever its case and accents`() {
    val couriers = group(Member.Name(Regex("доставка.*"), NameField.CALLER))

    assertTrue(claims(couriers, stranger.copy(name = "ДОСТАВКА Ёлки"), networkCountry = "NL"))
    assertFalse(claims(couriers, stranger.copy(name = "Банк"), networkCountry = "NL"))
  }

  @Test
  fun `without a name a name mask takes nobody, as the screening service never sees one`() {
    assertFalse(claims(group(Member.Name(Regex(".*"), NameField.ANY)), stranger, networkCountry = "NL"))
  }

  @Test
  fun `a ruleset with a name mask asks the dialer to wait for the name`() {
    val ruleset = Ruleset(Ruleset.SCHEMA, 0, 0, "NL", listOf(group(Member.Name(Regex("x"), NameField.CALLER))))

    assertEquals(true, ruleset.weighsNames())
    assertEquals(false, ruleset.copy(groups = listOf(group(Member.Prefix("3185", exact = false)))).weighsNames())
  }
}
