package io.github.frozik.smartdialer.core.database

import app.cash.sqldelight.db.QueryResult
import app.cash.sqldelight.db.SqlDriver

private const val SCHEMA_VERSIONS = "core.database"

/**
 * Brings every owner's tables to the version its build expects, each set on its own: a set met
 * for the first time is created, an older one migrated. The bookkeeping table is a set too.
 * A set newer than the build — the user went back to an older APK — is left as it is and
 * reported, never migrated down: the filter then lets every call through.
 */
fun prepareSchemaSets(driver: SqlDriver, sets: List<SchemaSet>): List<String> {
  val bookkeeping = SchemaSet(SCHEMA_VERSIONS, SchemaVersionsDatabase.Schema)
  val newer = mutableListOf<String>()
  val database = SchemaVersionsDatabase(driver)
  driver.execute(null, "PRAGMA foreign_keys = ON", 0)
  database.transaction {
    if (!schemaVersionsExist(driver)) {
      bookkeeping.schema.create(driver)
      database.schemaVersionsQueries.setVersion(SCHEMA_VERSIONS, bookkeeping.schema.version)
    }
    sets.forEach { set ->
      val stored = database.schemaVersionsQueries.versionOf(set.owner).executeAsOneOrNull()
      when {
        stored == null -> set.schema.create(driver)
        stored < set.schema.version -> set.schema.migrate(driver, stored, set.schema.version)
        stored > set.schema.version -> newer += set.owner
      }
      if (stored == null || stored < set.schema.version) database.schemaVersionsQueries.setVersion(set.owner, set.schema.version)
    }
  }
  return newer
}

private fun schemaVersionsExist(driver: SqlDriver): Boolean = driver
  .executeQuery(
    null,
    "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'schema_versions'",
    { cursor -> QueryResult.Value(cursor.next().value) },
    0,
  ).value
