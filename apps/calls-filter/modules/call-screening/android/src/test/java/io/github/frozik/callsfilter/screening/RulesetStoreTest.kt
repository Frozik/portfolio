package io.github.frozik.callsfilter.screening

import io.github.frozik.callsfilter.screening.adapters.android.RulesetRow
import io.github.frozik.callsfilter.screening.adapters.android.RulesetStore
import io.github.frozik.callsfilter.screening.application.RulesetLoad
import io.github.frozik.callsfilter.screening.domain.Ruleset
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import io.github.frozik.callsfilter.screening.wire.Ruleset as WireRuleset

private class MemoryRow : RulesetRow {
  var stored: Pair<Long, ByteArray>? = null
  var reads = 0

  override fun version(): Long? = stored?.first

  override fun bytes(): ByteArray? = stored?.second.also { reads += 1 }

  override fun write(bytes: ByteArray) {
    stored = (stored?.first ?: 0L) + 1 to bytes
  }

  override fun clear() {
    stored = null
  }
}

class RulesetStoreTest {
  private fun rulesetOf(schema: Int): ByteArray = WireRuleset.newBuilder().setSchema(schema).setHomeCountry("NL").build().toByteArray()

  @Test
  fun readsTheRulesetTheAppPublished() {
    val store = RulesetStore(MemoryRow())
    store.publish(rulesetOf(Ruleset.SCHEMA))

    assertTrue(store.current() is RulesetLoad.Loaded)
  }

  @Test
  fun decodesARulesetOnceUntilANewOneIsPublished() {
    val row = MemoryRow()
    val store = RulesetStore(row)
    store.publish(rulesetOf(Ruleset.SCHEMA))
    val first = store.current()

    assertSame(first, store.current())
    store.publish(rulesetOf(Ruleset.SCHEMA))
    store.current()
    assertEquals(2, row.reads)
  }

  @Test
  fun dropsARulesetOfAnotherSchemaAndWaitsForTheAppToPublishAgain() {
    val row = MemoryRow()
    val store = RulesetStore(row)
    store.publish(rulesetOf(Ruleset.SCHEMA + 1))

    assertEquals(RulesetLoad.Missing, store.current())
    assertNull(row.stored)
  }
}
