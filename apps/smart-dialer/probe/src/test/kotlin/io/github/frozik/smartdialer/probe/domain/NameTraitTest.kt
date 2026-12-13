package io.github.frozik.smartdialer.probe.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test

class NameTraitTest {
  private val salt = ByteArray(32) { it.toByte() }

  private fun present(name: String, number: String? = null) = NameTrait.of(name, number, salt) as NameTrait.Present

  @Test
  fun `a missing name and a blank one are told apart`() {
    assertEquals(NameTrait.Absent, NameTrait.of(null, null, salt))
    assertEquals(NameTrait.Empty, NameTrait.of("  ", null, salt))
  }

  @Test
  fun `a name is kept as its length and the kinds of characters in it`() {
    val trait = present("Иван Petrov 2")
    assertEquals(13, trait.length)
    assertEquals("LCDS", trait.classes)
  }

  @Test
  fun `a name the network filled with the caller's number is recognised as one`() {
    val trait = present("+31 (6) 1234-5678", number = "+31612345678")
    assertEquals(true, trait.numberLike)
    assertEquals(true, trait.equalsNumber)
    assertEquals(false, present("KPN Zakelijk", number = "+31612345678").numberLike)
  }

  @Test
  fun `the same name in another case or with accents gets the same tag, another name another one`() {
    assertEquals(present("José ALVES").tag, present("jose alves").tag)
    assertNotEquals(present("Jose Alves").tag, present("Jose Alvez").tag)
    assertEquals(8, present("Jose").tag.length)
  }

  @Test
  fun `the tag depends on the device's salt`() {
    val otherSalt = ByteArray(32) { 7 }
    assertNotEquals(present("Jose").tag, (NameTrait.of("Jose", null, otherSalt) as NameTrait.Present).tag)
  }

  @Test
  fun `the journal fields carry the traits under the source's prefix, never the name`() {
    val fields = present("Alice").fields("cdn")
    assertEquals(setOf("cdn", "cdn.len", "cdn.cls", "cdn.num", "cdn.eqnum", "cdn.tag"), fields.keys)
    assertEquals(false, fields.values.contains("Alice"))
  }
}
