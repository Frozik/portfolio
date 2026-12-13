package io.github.frozik.smartdialer.probe.infrastructure

import android.content.Context
import java.io.File
import java.security.SecureRandom

private const val SALT_BYTES = 32
private const val SALT_FILE = "salt"

/** The device's key for name tags: made once, kept in the app's own storage, never exported. */
internal fun deviceSalt(storage: Context): ByteArray {
  val file = File(storage.filesDir, SALT_FILE)
  if (file.exists()) return file.readBytes()
  val salt = ByteArray(SALT_BYTES).also(SecureRandom()::nextBytes)
  file.writeBytes(salt)
  return salt
}
