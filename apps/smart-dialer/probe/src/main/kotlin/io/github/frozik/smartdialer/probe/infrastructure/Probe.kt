package io.github.frozik.smartdialer.probe.infrastructure

import android.content.Context

/** The probe's parts, made once per process: its storage is the device-protected one, readable before the first unlock. */
internal class Probe private constructor(context: Context) {
  private val storage = context.createDeviceProtectedStorageContext()
  val salt = deviceSalt(storage)
  val journal = ProbeJournal(context.applicationContext, storage)
  val reconciliation = RowReconciliation(context.applicationContext, journal, salt)

  companion object {
    @Volatile private var instance: Probe? = null

    fun of(context: Context): Probe = instance ?: synchronized(this) { instance ?: Probe(context).also { instance = it } }
  }
}
