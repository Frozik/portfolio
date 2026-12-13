package io.github.frozik.smartdialer.feature.dialpad.application

import io.github.frozik.smartdialer.feature.dialpad.domain.Dialed
import io.github.frozik.smartdialer.feature.dialpad.domain.Suggestion
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.flow.updateAndGet
import kotlinx.coroutines.launch

/**
 * The dialpad: the number being dialled and the call it ends in. «Call» with nothing dialled puts
 * the last number called into the field instead of calling, as Google's dialer does; after a call
 * is placed the field is empty again.
 */
class DialpadModel(
  private val placer: CallPlacer,
  private val lastOutgoing: LastOutgoing,
  private val tones: KeyTones,
  suggest: KeySuggestions,
  emergency: EmergencyCheck,
  private val codes: DialerCodes,
  private val scope: CoroutineScope,
  private val speedDial: SpeedDial = SpeedDial { null },
) {
  /** The IMEIs `*#06#` asked for, while their dialog is open. */
  val deviceIds = DeviceIdsAnswer()

  private val dialed = MutableStateFlow(Dialed())
  val state: StateFlow<Dialed> = dialed.asStateFlow()

  /** Whether the number dialled so far reaches emergency services. */
  val emergency: Flow<Boolean> = dialed.map { !it.empty && emergency.isEmergency(it.text) }.distinctUntilChanged()

  /** The contacts the number dialled so far points to; none for an empty field. */
  val suggestions: Flow<List<Suggestion>> = suggest.forKeys(dialed.map { it.text })

  fun press(key: Char) {
    tones.start(key)
    val now = dialed.updateAndGet { it.press(key) }
    now.secretCode?.let { code ->
      codes.secret(code)
      clear()
    }
    if (now.asksDeviceIds) {
      deviceIds.show(codes.deviceIds())
      clear()
    }
  }

  /**
   * A long press on 2 to 9 with nothing else dialled: the key's number is called, the digit the press
   * typed taken back. False when the key has no number: the digit stays.
   */
  fun speedDial(key: Char): Boolean {
    if (dialed.value.text != key.toString()) return false
    val number = speedDial.numberFor(key) ?: return false
    clear()
    placer.place(number)
    return true
  }

  /** A pause or a wait after the number, from the field's menu. */
  fun mark(mark: Char) = dialed.update { it.mark(mark) }

  fun release() = tones.stop()

  fun plus() = dialed.update(Dialed::plus)

  fun backspace() = dialed.update(Dialed::backspace)

  fun clear() {
    dialed.value = Dialed()
  }

  /** A number handed over from outside — a `tel:` link — replaces what was dialled. */
  fun fill(raw: String) {
    dialed.value = Dialed.of(raw)
  }

  /** A suggestion's number is called as it is, and the field empties as after any call. */
  fun call(number: String) {
    placer.place(number)
    clear()
  }

  fun call() {
    val number = dialed.value
    if (number.empty) {
      scope.launch { lastOutgoing.number()?.let(::fill) }
      return
    }
    placer.place(number.text)
    clear()
  }
}

/** The answer to `*#06#` while its dialog is open: each SIM slot's IMEI, an empty list when the phone keeps them. */
class DeviceIdsAnswer {
  private val shown = MutableStateFlow<List<String>?>(null)
  val ids: StateFlow<List<String>?> = shown.asStateFlow()

  internal fun show(ids: List<String>) {
    shown.value = ids
  }

  fun close() {
    shown.value = null
  }
}
