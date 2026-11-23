package io.github.frozik.callsfilter.screening.adapters.android

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

private const val DATABASE_NAME = "calls-filter-service.db"

/** The schema files in assets, `001-….sql` onwards: file N takes the database to version N. */
private const val SCHEMA_DIRECTORY = "database"

/**
 * The app's one database: the call journal and the diagnostics, the app's documents, the
 * service's settings, the ruleset and the numbering catalogue. The service and the app's
 * JavaScript reach it through this one connection, so two copies of SQLite never share the file.
 */
class LocalDatabase private constructor(private val context: Context, private val schema: List<String>) : SQLiteOpenHelper(context, DATABASE_NAME, null, schema.size) {
  override fun onConfigure(database: SQLiteDatabase) {
    database.enableWriteAheadLogging()
  }

  override fun onCreate(database: SQLiteDatabase) = migrate(database, 0)

  override fun onUpgrade(database: SQLiteDatabase, oldVersion: Int, newVersion: Int) = migrate(database, oldVersion)

  /** An older app over a newer database: Android would refuse to open it, the service would stop screening. */
  override fun onDowngrade(database: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
    val tables =
      database.rawQuery("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name != 'android_metadata'", null).use { cursor ->
        buildList { while (cursor.moveToNext()) add(cursor.getString(0)) }
      }
    tables.forEach { database.execSQL("DROP TABLE IF EXISTS \"$it\"") }
    migrate(database, 0)
  }

  override fun onOpen(database: SQLiteDatabase) {
    LegacyStores(context).moveInto(database)
  }

  private fun migrate(database: SQLiteDatabase, fromVersion: Int) {
    schema.drop(fromVersion).flatMap(::sqlStatements).forEach(database::execSQL)
  }

  companion object {
    @Volatile private var instance: LocalDatabase? = null

    fun of(context: Context): LocalDatabase = instance ?: synchronized(this) { instance ?: open(context.applicationContext).also { instance = it } }

    private fun open(context: Context): LocalDatabase {
      val files = context.assets.list(SCHEMA_DIRECTORY).orEmpty().sorted()
      val schema = files.map { file -> context.assets.open("$SCHEMA_DIRECTORY/$file").bufferedReader().use { it.readText() } }
      return LocalDatabase(context, schema)
    }
  }
}
