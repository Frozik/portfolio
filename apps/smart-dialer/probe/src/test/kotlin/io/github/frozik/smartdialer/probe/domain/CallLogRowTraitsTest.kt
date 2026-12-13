package io.github.frozik.smartdialer.probe.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class CallLogRowTraitsTest {
  @Test
  fun `the columns holding a name are found among all of the row's, places and numbers aside`() {
    val row =
      mapOf(
        "number" to "+31612345678",
        "cnip_name" to "Acme BV",
        "name" to "Acme BV",
        "geocoded_location" to "Nederland",
        "type" to "3",
        "presentation" to "1",
      )
    val fields = CallLogRowTraits.of(row, row["number"], ByteArray(32))
    assertEquals("cnip_name,name", fields["cols"])
    assertEquals(fields["cnip_name.tag"], fields["name.tag"])
    assertEquals("3", fields["type"])
  }
}
