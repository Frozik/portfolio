package io.github.frozik.smartdialer.core.database

import app.cash.sqldelight.Query
import app.cash.sqldelight.driver.jdbc.sqlite.JdbcSqliteDriver
import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * One driver per process is the change bus: a write by one owner's queries tells every query
 * listening on its table, of any database object on the same driver, before the write returns.
 */
class ChangeBusTest {
  @Test
  fun `a write through one database object reaches a listening query of another on the same driver`() {
    val driver = JdbcSqliteDriver(JdbcSqliteDriver.IN_MEMORY)
    prepareSchemaSets(driver, emptyList())
    val writer = SchemaVersionsDatabase(driver).schemaVersionsQueries
    val listened = SchemaVersionsDatabase(driver).schemaVersionsQueries.versionOf("call")
    var told = 0
    listened.addListener(Query.Listener { told++ })
    writer.setVersion("call", 7)
    assertEquals(1, told)
    assertEquals(7L, listened.executeAsOne())
  }
}
