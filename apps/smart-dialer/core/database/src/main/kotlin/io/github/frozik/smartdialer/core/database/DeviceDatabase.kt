package io.github.frozik.smartdialer.core.database

import android.content.Context
import androidx.sqlite.db.SupportSQLiteDatabase
import androidx.sqlite.db.SupportSQLiteOpenHelper
import androidx.sqlite.db.framework.FrameworkSQLiteOpenHelperFactory
import app.cash.sqldelight.db.SqlDriver
import app.cash.sqldelight.driver.android.AndroidSqliteDriver

/** The helper's own version stays 1: versions are kept per owner by [prepareSchemaSets]. */
private const val HELPER_VERSION = 1

/**
 * The app's one database file, in device-protected storage: a call is screened and its ringing
 * decided before the first unlock too. One driver — one connection — per process, so every
 * write, the in-call service's included, reaches every query listening on its tables.
 */
fun openDeviceDatabase(context: Context, name: String): SqlDriver {
  val helper =
    FrameworkSQLiteOpenHelperFactory().create(
      SupportSQLiteOpenHelper.Configuration
        .builder(context.createDeviceProtectedStorageContext())
        .name(name)
        .callback(
          object : SupportSQLiteOpenHelper.Callback(HELPER_VERSION) {
            override fun onCreate(db: SupportSQLiteDatabase) = Unit

            override fun onUpgrade(db: SupportSQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit
          },
        ).build(),
    )
  helper.setWriteAheadLoggingEnabled(true)
  return AndroidSqliteDriver(helper)
}
