package io.github.frozik.smartdialer.testline

import android.os.Bundle
import android.telecom.TelecomManager

/** What a test asks of one incoming call: who calls, the name and when it arrives, its presentations, and whether the network marks it as emergency services calling back. */
data class RingScenario(
  val number: String,
  val numberPresentation: Int,
  val name: String?,
  val namePresentation: Int,
  val nameAfterMs: Long,
  val emergencyCallback: Boolean = false,
) {
  fun toBundle(): Bundle = Bundle().apply {
    putString(NUMBER, number)
    putInt(NUMBER_PRESENTATION, numberPresentation)
    putString(NAME, name)
    putInt(NAME_PRESENTATION, namePresentation)
    putLong(NAME_AFTER_MS, nameAfterMs)
    putBoolean(EMERGENCY_CALLBACK, emergencyCallback)
  }

  companion object {
    private const val NUMBER = "testline.number"
    private const val NUMBER_PRESENTATION = "testline.number_presentation"
    private const val NAME = "testline.name"
    private const val NAME_PRESENTATION = "testline.name_presentation"
    private const val NAME_AFTER_MS = "testline.name_after_ms"
    private const val EMERGENCY_CALLBACK = "testline.emergency_callback"

    fun of(extras: Bundle): RingScenario = RingScenario(
      number = extras.getString(NUMBER).orEmpty(),
      numberPresentation = extras.getInt(NUMBER_PRESENTATION, TelecomManager.PRESENTATION_ALLOWED),
      name = extras.getString(NAME),
      namePresentation = extras.getInt(NAME_PRESENTATION, TelecomManager.PRESENTATION_ALLOWED),
      nameAfterMs = extras.getLong(NAME_AFTER_MS),
      emergencyCallback = extras.getBoolean(EMERGENCY_CALLBACK),
    )
  }
}
