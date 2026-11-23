package io.github.frozik.callsfilter.screening.adapters.android

/** The ruleset's one row in the app's database. */
class SqliteRulesetRow(private val database: LocalDatabase) : RulesetRow {
  override fun version(): Long? = database.readableDatabase.rawQuery("SELECT version FROM ruleset WHERE id = 1", null).use { cursor ->
    if (cursor.moveToFirst()) cursor.getLong(0) else null
  }

  override fun bytes(): ByteArray? = database.readableDatabase.rawQuery("SELECT bytes FROM ruleset WHERE id = 1", null).use { cursor ->
    if (cursor.moveToFirst()) cursor.getBlob(0) else null
  }

  override fun write(bytes: ByteArray) {
    database.writableDatabase.execSQL(
      "INSERT INTO ruleset (id, bytes, version) VALUES (1, ?, 1) ON CONFLICT (id) DO UPDATE SET bytes = excluded.bytes, version = ruleset.version + 1",
      arrayOf<Any>(bytes),
    )
  }

  override fun clear() {
    database.writableDatabase.delete("ruleset", null, null)
  }
}
