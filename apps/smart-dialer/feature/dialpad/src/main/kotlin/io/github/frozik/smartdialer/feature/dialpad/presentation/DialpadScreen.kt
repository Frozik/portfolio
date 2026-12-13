package io.github.frozik.smartdialer.feature.dialpad.presentation

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

/** A contact the keys point to, as the skin lists it over the keys. */
data class KeyMatch(val contactId: Long, val name: String, val nameMatch: IntRange?, val label: String?, val number: String, val photo: String? = null)

/**
 * The dialpad as a skin draws it: the number so far, as typed, the contacts it points to, whether it
 * is an emergency number, and the IMEIs `*#06#` asked for while their dialog is open.
 */
data class DialpadState(
  val dialed: String,
  val matches: List<KeyMatch>,
  val emergency: Boolean,
  val deviceIds: List<String>? = null,
  /** The clipboard holds what looks like a number: «Paste number» is offered in the empty field. */
  val pasteOffered: Boolean = false,
)

/** What the dialpad's keys do; the skin draws, the feature acts. */
interface DialpadActions : DialpadMarks {
  fun press(key: Char)

  fun release()

  /** A long press on zero. */
  fun plus()

  /** A long press on 2 to 9: the number put on the key, if any. */
  fun speedDial(key: Char)

  fun backspace()

  /** A long press on the backspace. */
  fun clear()

  fun call()

  fun callMatch(number: String)

  /** A new contact with the number dialled, in the phone's contacts app. */
  fun addContact()

  fun closeDeviceIds()
}

/** The field's menu: what goes after the number for the tones a service asks for; the clipboard's offer. */
interface DialpadMarks {
  /** The clipboard's number into the field. */
  fun paste()

  /** «✕» on the offer: away until something new is copied. */
  fun dismissPaste()

  /** A two-second pause after the number. */
  fun pause()

  /** A stop after the number until the user confirms the rest. */
  fun waitMark()
}

/** How a skin draws the dialpad tab. */
interface DialpadSkin {
  @Composable
  fun Dialpad(state: DialpadState, actions: DialpadActions, modifier: Modifier)
}
