package io.github.frozik.callsfilter.screening.bridge

import android.database.Cursor
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import io.github.frozik.callsfilter.screening.adapters.android.LocalDatabase
import io.github.frozik.callsfilter.screening.adapters.android.NumberingSeed

private fun valueAt(cursor: Cursor, index: Int): Any? = when (cursor.getType(index)) {
  Cursor.FIELD_TYPE_NULL -> null
  Cursor.FIELD_TYPE_INTEGER -> cursor.getLong(index).toDouble()
  Cursor.FIELD_TYPE_FLOAT -> cursor.getDouble(index)
  else -> cursor.getString(index)
}

/** A statement as JavaScript sends it: the SQL and the values of its `?`. */
private fun statementOf(statement: Map<String, Any?>): Pair<String, Array<Any?>> {
  val sql = statement["sql"] as? String ?: error("a statement carries its SQL")
  val args = (statement["args"] as? List<*>).orEmpty().toTypedArray<Any?>()
  return sql to args
}

/**
 * The app's documents and catalogue as JavaScript reads and writes them, through the one
 * connection the service uses too. Every `run` is one transaction: all of it lands, or none.
 */
internal fun ModuleDefinitionBuilder.databaseFunctions(database: () -> LocalDatabase, numberingSeed: () -> NumberingSeed) {
  // A promise taken and resolved by hand: an async function without arguments may never settle.
  AsyncFunction("numberingPrepare") { promise: Promise ->
    numberingSeed().prepare()
    promise.resolve(null)
  }

  AsyncFunction("databaseQuery") { sql: String, args: List<String> ->
    database().readableDatabase.rawQuery(sql, args.toTypedArray()).use { cursor ->
      buildList {
        while (cursor.moveToNext()) {
          add((0 until cursor.columnCount).associate { cursor.getColumnName(it) to valueAt(cursor, it) })
        }
      }
    }
  }

  AsyncFunction("databaseRun") { statements: List<Map<String, Any?>> ->
    val writable = database().writableDatabase
    writable.beginTransaction()
    try {
      statements.map(::statementOf).forEach { (sql, args) -> writable.execSQL(sql, args) }
      writable.setTransactionSuccessful()
    } finally {
      writable.endTransaction()
    }
  }
}
