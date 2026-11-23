package io.github.frozik.callsfilter.screening

import io.github.frozik.callsfilter.screening.adapters.android.SeedPlan
import io.github.frozik.callsfilter.screening.adapters.android.ShippedHeader
import io.github.frozik.callsfilter.screening.adapters.android.ShippedSource
import io.github.frozik.callsfilter.screening.adapters.android.shippedHeader
import io.github.frozik.callsfilter.screening.adapters.android.shippedRow
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

private const val SHIPPED_AT = 1_000L

class ShippedNumberingTest {
  private val header = ShippedHeader("v1", listOf(ShippedSource("kody.su", SHIPPED_AT, listOf("7986", "7900"))))

  @Test
  fun readsTheTableTheApkShips() {
    val lines = File("src/main/assets/numbering-ranges.tsv").readLines()
    val shipped = shippedHeader(lines)

    assertTrue(shipped.version.isNotEmpty())
    assertEquals(listOf("kody.su"), shipped.sources.map { it.name })
    assertEquals("mts", lines.filterNot { it.startsWith("#") }.map(::shippedRow).first { it.prefix == "798650" }.fields[1])
  }

  @Test
  fun refillsEverythingWhenNothingWasDownloadedSinceTheTableWasMade() {
    val plan = SeedPlan(header, listOf(ShippedSource("kody.su", SHIPPED_AT, listOf("7986"))))

    assertEquals(emptySet<String>(), plan.kept)
    assertTrue(plan.takes(shippedRow("798650\tkody.su\tRU\tmts\t\t\t")))
  }

  @Test
  fun keepsTheCodesASourceDownloadedAfterTheTableWasMade() {
    val plan = SeedPlan(header, listOf(ShippedSource("kody.su", SHIPPED_AT + 1, listOf("7986"))))

    assertEquals(setOf("kody.su"), plan.kept)
    assertFalse(plan.takes(shippedRow("798650\tkody.su\tRU\tmts\t\t\t")))
    assertFalse(plan.takes(shippedRow("79861\tshipped\tRU\t\t\t\t")))
    assertTrue(plan.takes(shippedRow("7495\tshipped\tRU\t\t\tmoscow\t")))
    assertEquals(emptyList<ShippedSource>(), plan.recorded)
  }
}
