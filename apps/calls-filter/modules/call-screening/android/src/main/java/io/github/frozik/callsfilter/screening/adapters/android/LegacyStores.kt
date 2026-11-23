package io.github.frozik.callsfilter.screening.adapters.android

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import org.json.JSONObject
import java.io.File

/** Where the app's JavaScript kept its documents before the one database: expo-sqlite's file. */
private const val LEGACY_DOCUMENTS = "SQLite/calls-filter.db"
private val LEGACY_DOCUMENT_FILES = listOf("", "-wal", "-shm", "-journal")

/** Where the service read the published ruleset before it moved into the database. */
private const val LEGACY_RULESET = "ruleset.pb"

/** The service's former SharedPreferences files, and the prefix their keys take in the settings. */
internal const val AUTO_REPLY_PREFIX = "auto-reply:"
private val LEGACY_PREFERENCES = mapOf("calls-filter-runtime" to "", "calls-filter-auto-replies" to AUTO_REPLY_PREFIX)

/**
 * Moves what the app kept outside the one database into it, once: the documents from
 * expo-sqlite's file, the ruleset file and the service's SharedPreferences. Each is deleted only after its rows
 * are in, so a move cut short is done again at the next open, never lost.
 */
class LegacyStores(private val context: Context) {
  fun moveInto(database: SQLiteDatabase) {
    if (!database.isReadOnly) {
      moveDocuments(database)
      moveRuleset(database)
      LEGACY_PREFERENCES.forEach { (name, prefix) -> movePreferences(database, name, prefix) }
    }
  }

  private fun moveDocuments(database: SQLiteDatabase) {
    val file = File(context.filesDir, LEGACY_DOCUMENTS)
    if (!file.exists()) {
      return
    }
    database.execSQL("ATTACH DATABASE ? AS legacy", arrayOf(file.path))
    try {
      val hasDocuments =
        database.rawQuery("SELECT 1 FROM legacy.sqlite_master WHERE type = 'table' AND name = 'documents'", null).use { it.moveToFirst() }
      if (hasDocuments) {
        database.execSQL("INSERT OR IGNORE INTO main.documents (key, value) SELECT key, value FROM legacy.documents")
        val keys = database.rawQuery("SELECT key FROM legacy.documents ORDER BY key", null).use { cursor -> buildList { while (cursor.moveToNext()) add(cursor.getString(0)) } }
        note(database, "documents-moved", mapOf("documents" to keys.joinToString(",")))
      }
    } finally {
      database.execSQL("DETACH DATABASE legacy")
    }
    LEGACY_DOCUMENT_FILES.forEach { File(file.path + it).delete() }
  }

  private fun moveRuleset(database: SQLiteDatabase) {
    val file = File(context.filesDir, LEGACY_RULESET)
    if (!file.exists()) {
      return
    }
    database.execSQL("INSERT OR IGNORE INTO ruleset (id, bytes, version) VALUES (1, ?, 1)", arrayOf<Any>(file.readBytes()))
    file.delete()
    note(database, "ruleset-moved", emptyMap())
  }

  private fun movePreferences(database: SQLiteDatabase, name: String, prefix: String) {
    val preferences = context.getSharedPreferences(name, Context.MODE_PRIVATE)
    val entries = preferences.all
    if (entries.isEmpty()) {
      return
    }
    val rows =
      entries.mapNotNull { (key, value) ->
        value?.let {
          ContentValues().apply {
            put("key", prefix + key)
            put("value", it.toString())
          }
        }
      }
    database.beginTransaction()
    try {
      rows.forEach { database.insertWithOnConflict("settings", null, it, SQLiteDatabase.CONFLICT_IGNORE) }
      database.setTransactionSuccessful()
    } finally {
      database.endTransaction()
    }
    preferences.edit().clear().commit()
    context.deleteSharedPreferences(name)
    note(database, "settings-moved", mapOf("file" to name, "settings" to rows.size.toString()))
  }

  /** What moved, in the diagnostics the user can export: the service's log is not open yet here. */
  private fun note(database: SQLiteDatabase, event: String, fields: Map<String, String>) {
    database.execSQL(
      "INSERT INTO diagnostics (epoch_ms, level, category, event, fields) VALUES (?, 'info', 'app', ?, ?)",
      arrayOf<Any>(System.currentTimeMillis(), event, JSONObject(fields).toString()),
    )
  }
}
