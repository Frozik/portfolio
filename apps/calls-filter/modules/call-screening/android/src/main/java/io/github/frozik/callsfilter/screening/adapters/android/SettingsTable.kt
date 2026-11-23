package io.github.frozik.callsfilter.screening.adapters.android

import android.content.ContentValues

/** The service's small facts, one text per key, in the app's one database. */
class SettingsTable(private val database: LocalDatabase) {
  fun text(key: String): String? = database.readableDatabase.rawQuery("SELECT value FROM settings WHERE key = ?", arrayOf(key)).use { cursor ->
    if (cursor.moveToFirst()) cursor.getString(0) else null
  }

  /** `null` forgets the key. */
  fun putText(key: String, value: String?) {
    val writable = database.writableDatabase
    if (value == null) {
      writable.delete("settings", "key = ?", arrayOf(key))
    } else {
      writable.insertWithOnConflict(
        "settings",
        null,
        ContentValues().apply {
          put("key", key)
          put("value", value)
        },
        android.database.sqlite.SQLiteDatabase.CONFLICT_REPLACE,
      )
    }
  }

  fun long(key: String): Long? = text(key)?.toLongOrNull()

  fun putLong(key: String, value: Long?) = putText(key, value?.toString())

  /** The keys that start with `prefix`. */
  fun keys(prefix: String): List<String> = database.readableDatabase.rawQuery("SELECT key FROM settings WHERE key >= ? AND key < ?", arrayOf(prefix, "$prefix￿")).use { cursor ->
    buildList { while (cursor.moveToNext()) add(cursor.getString(0)) }
  }
}
