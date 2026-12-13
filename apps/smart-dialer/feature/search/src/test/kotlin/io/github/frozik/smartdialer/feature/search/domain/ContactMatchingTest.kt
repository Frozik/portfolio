package io.github.frozik.smartdialer.feature.search.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class ContactMatchingTest {
  private val anna = ContactPhone(1, "Анна Тест", "+31 6 0000 0001", "Mobile", starred = false)
  private val artem = ContactPhone(2, "Artem Korennov", "+7 906 205 44 22", "Mobile", starred = false)
  private val boris = ContactPhone(3, "Boris Proba", "020 555 0102", null, starred = true)

  @Test
  fun `the keys spell the start of any word of the name, Latin or Cyrillic`() {
    assertEquals(listOf(artem), matchKeys(listOf(anna, artem, boris), "2783").map { it.phone })
    assertEquals(listOf(anna), matchKeys(listOf(anna, artem, boris), "6366").map { it.phone })
    assertEquals(5 until 9, matchKeys(listOf(anna), "6366").single().nameMatch)
  }

  @Test
  fun `the keys found in the number match it, with no part of the name stressed`() {
    val found = matchKeys(listOf(anna, artem, boris), "5550")
    assertEquals(listOf(boris), found.map { it.phone })
    assertEquals(null, found.single().nameMatch)
  }

  @Test
  fun `text matches the start of a word whatever its case`() {
    assertEquals(listOf(artem), matchText(listOf(anna, artem, boris), "kor").map { it.phone })
    assertEquals(listOf(anna), matchText(listOf(anna, artem, boris), "тЕс").map { it.phone })
  }

  @Test
  fun `favourites come first, then the names in order`() {
    assertEquals(listOf(boris, artem, anna), matchKeys(listOf(anna, artem, boris), "2").map { it.phone })
  }

  @Test
  fun `a number typed in the field finds its contact`() {
    assertEquals(listOf(artem), matchText(listOf(anna, artem, boris), "906 205").map { it.phone })
  }
}
