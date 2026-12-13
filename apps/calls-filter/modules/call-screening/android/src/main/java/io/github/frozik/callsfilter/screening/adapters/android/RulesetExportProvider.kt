package io.github.frozik.callsfilter.screening.adapters.android

import android.content.ContentProvider
import android.content.ContentValues
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri

/**
 * The published ruleset, read-only, for Smart Dialer to take over the filter: its bytes and their
 * version, one row. Only an app signed with the same key may read it (`signature` permission).
 */
class RulesetExportProvider : ContentProvider() {
  override fun onCreate(): Boolean = true

  override fun query(uri: Uri, projection: Array<out String>?, selection: String?, selectionArgs: Array<out String>?, sortOrder: String?): Cursor {
    val row = SqliteRulesetRow(ScreeningRuntime.of(requireNotNull(context)).database)
    val cursor = MatrixCursor(arrayOf(VERSION, BYTES))
    val version = row.version()
    val bytes = row.bytes()
    if (version != null && bytes != null) cursor.addRow(arrayOf<Any>(version, bytes))
    return cursor
  }

  override fun getType(uri: Uri): String? = null

  override fun insert(uri: Uri, values: ContentValues?): Uri? = null

  override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int = 0

  override fun update(uri: Uri, values: ContentValues?, selection: String?, selectionArgs: Array<out String>?): Int = 0

  private companion object {
    const val VERSION = "version"
    const val BYTES = "bytes"
  }
}
