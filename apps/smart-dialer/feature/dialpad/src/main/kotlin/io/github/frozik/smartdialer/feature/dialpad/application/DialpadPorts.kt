package io.github.frozik.smartdialer.feature.dialpad.application

import io.github.frozik.smartdialer.feature.dialpad.domain.Suggestion
import kotlinx.coroutines.flow.Flow

/** Hands a number to Telecom to call; Telecom then binds the dialer's in-call service. */
fun interface CallPlacer {
  fun place(number: String)
}

/** Whether a number reaches emergency services: then the keypad says so before the call. */
fun interface EmergencyCheck {
  fun isEmergency(number: String): Boolean
}

/** The number of the last call the user placed, as the call log keeps it; null with none or no permission. */
fun interface LastOutgoing {
  suspend fun number(): String?
}

/** The contacts the keys typed so far point to, as the keys change. */
fun interface KeySuggestions {
  fun forKeys(keys: Flow<String>): Flow<List<Suggestion>>
}

/** What the keypad hands the phone for its codes: a secret code to its apps, and the phone's IMEIs, when the dialer may read them. */
interface DialerCodes {
  fun secret(code: String)

  /** Every SIM slot's IMEI; empty when the phone keeps them from the dialer. */
  fun deviceIds(): List<String>
}

/** The numbers the user put on the keys 2 to 9: a long press on the key calls it. */
fun interface SpeedDial {
  fun numberFor(key: Char): String?
}

/** The tone of a key as it is pressed, when the user's setting asks for one. */
interface KeyTones {
  fun start(key: Char)

  fun stop()
}
