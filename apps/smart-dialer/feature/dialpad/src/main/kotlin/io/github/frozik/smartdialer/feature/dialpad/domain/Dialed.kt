package io.github.frozik.smartdialer.feature.dialpad.domain

/** The keys of the dialpad, in the order they are laid out. */
val DIAL_KEYS = listOf('1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#')

private const val PLUS = '+'

/** A two-second pause before the rest is sent as tones; the system dialer writes it as a comma. */
const val PAUSE = ','

/** A stop before the rest, which is sent once the user confirms; written as a semicolon. */
const val WAIT = ';'

private val DIALABLE = DIAL_KEYS.toSet() + PLUS + PAUSE + WAIT

/** A code the phone's own apps listen for: `*#*#4636#*#*` opens the testing menu. */
private val SECRET_CODE = Regex("""\*#\*#(\d+)#\*#\*""")

/** The code that shows the phone's IMEI. */
const val DEVICE_IDS_CODE = "*#06#"

/**
 * What the user has dialled so far, as typed: digits, the star and the hash, a plus only at the
 * start, where a long press on zero puts it, and pauses and waits after the number. Pasted or
 * handed-over numbers keep only those.
 */
@JvmInline
value class Dialed(val text: String = "") {
  val empty get() = text.isEmpty()

  fun press(key: Char): Dialed = if (key in DIAL_KEYS) Dialed(text + key) else this

  /** A long press on zero: the zero it typed becomes a plus, and only at the very start. */
  fun plus(): Dialed {
    val withoutZero = text.removeSuffix("0")
    return if (withoutZero.isEmpty()) Dialed(PLUS.toString()) else Dialed(withoutZero + '0')
  }

  fun backspace(): Dialed = Dialed(text.dropLast(1))

  /** A pause or a wait goes after a number, never first. */
  fun mark(mark: Char): Dialed = if (text.isEmpty() || mark !in setOf(PAUSE, WAIT)) this else Dialed(text + mark)

  /** The digits of a secret code once it is typed whole: the system dialer acts on it without «Call». */
  val secretCode: String? get() = SECRET_CODE.matchEntire(text)?.groupValues?.get(1)

  val asksDeviceIds: Boolean get() = text == DEVICE_IDS_CODE

  companion object {
    /** A number from outside — a `tel:` link, the clipboard — reduced to what can be dialled. */
    fun of(raw: String): Dialed {
      val kept = raw.filter { it in DIALABLE }
      val leadingPlus = kept.startsWith(PLUS)
      return Dialed((if (leadingPlus) "+" else "") + kept.filter { it != PLUS })
    }
  }
}
