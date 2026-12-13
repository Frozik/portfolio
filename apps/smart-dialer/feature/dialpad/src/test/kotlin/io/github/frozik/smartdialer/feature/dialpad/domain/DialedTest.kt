package io.github.frozik.smartdialer.feature.dialpad.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class DialedTest {
  @Test
  fun `keys add up in order, the backspace takes the last one off`() {
    val dialed = Dialed().press('0').press('6').press('*').press('#')
    assertEquals("06*#", dialed.text)
    assertEquals("06*", dialed.backspace().text)
  }

  @Test
  fun `a long press on zero at the start makes the plus, anywhere else it stays a zero`() {
    assertEquals("+", Dialed().press('0').plus().text)
    assertEquals("+3", Dialed().press('0').plus().press('3').text)
    assertEquals("310", Dialed.of("31").press('0').plus().text)
  }

  @Test
  fun `a handed-over number keeps only what can be dialled, the plus only at the start`() {
    assertEquals("+31612345678", Dialed.of("+31 (6) 1234-5678").text)
    assertEquals("0612345678", Dialed.of("06+1234 5678").text)
  }
}
