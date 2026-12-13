package io.github.frozik.smartdialer.probe.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class JsonLineTest {
  @Test
  fun `text, numbers and flags make one line of JSON`() {
    assertEquals(
      """{"a":"x","n":3,"l":12345678901,"b":true}""",
      JsonLine.encode(linkedMapOf("a" to "x", "n" to 3, "l" to 12345678901L, "b" to true)),
    )
  }

  @Test
  fun `quotes, backslashes and control characters are escaped`() {
    assertEquals("""{"k":"a\"b\\c\u000a"}""", JsonLine.encode(mapOf("k" to "a\"b\\c\n")))
  }
}
