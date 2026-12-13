package io.github.frozik.smartdialer.core.database

import app.cash.sqldelight.db.AfterVersion
import app.cash.sqldelight.db.QueryResult
import app.cash.sqldelight.db.SqlDriver
import app.cash.sqldelight.db.SqlSchema
import app.cash.sqldelight.driver.jdbc.sqlite.JdbcSqliteDriver
import org.junit.Assert.assertEquals
import org.junit.Test

class SchemaSetsTest {
  private class Steps(override val version: Long, private val table: String) : SqlSchema<QueryResult.Value<Unit>> {
    val applied = mutableListOf<String>()

    override fun create(driver: SqlDriver): QueryResult.Value<Unit> {
      driver.execute(null, "CREATE TABLE $table (id INTEGER PRIMARY KEY, note TEXT)", 0)
      applied += "create $version"
      return QueryResult.Unit
    }

    override fun migrate(driver: SqlDriver, oldVersion: Long, newVersion: Long, vararg callbacks: AfterVersion): QueryResult.Value<Unit> {
      applied += "migrate $oldVersion→$newVersion"
      return QueryResult.Unit
    }
  }

  private val driver = JdbcSqliteDriver(JdbcSqliteDriver.IN_MEMORY)
  private val versions = SchemaVersionsDatabase(driver).schemaVersionsQueries

  @Test
  fun `the first start creates every owner's tables and records their versions`() {
    val calls = Steps(1, "call_notes")
    val filter = Steps(3, "ruleset")
    prepareSchemaSets(driver, listOf(SchemaSet("call", calls), SchemaSet("filter", filter)))
    assertEquals(listOf("create 1", "create 3"), calls.applied + filter.applied)
    assertEquals(listOf(1L, 3L), listOf(versions.versionOf("call").executeAsOne(), versions.versionOf("filter").executeAsOne()))
  }

  @Test
  fun `an owner whose tables grew is migrated alone`() {
    prepareSchemaSets(driver, listOf(SchemaSet("call", Steps(1, "call_notes")), SchemaSet("filter", Steps(1, "ruleset"))))
    val calls = Steps(1, "call_notes")
    val filter = Steps(2, "ruleset")
    prepareSchemaSets(driver, listOf(SchemaSet("call", calls), SchemaSet("filter", filter)))
    assertEquals(listOf<String>(), calls.applied)
    assertEquals(listOf("migrate 1→2"), filter.applied)
    assertEquals(2L, versions.versionOf("filter").executeAsOne())
  }

  @Test
  fun `tables newer than the app are left as they are and reported`() {
    prepareSchemaSets(driver, listOf(SchemaSet("filter", Steps(4, "ruleset"))))
    val older = Steps(2, "ruleset")
    assertEquals(listOf("filter"), prepareSchemaSets(driver, listOf(SchemaSet("filter", older))))
    assertEquals(listOf<String>(), older.applied)
    assertEquals(4L, versions.versionOf("filter").executeAsOne())
  }
}
