package io.github.frozik.smartdialer.feature.dialpad.application

import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.runCurrent
import org.junit.Assert.assertEquals
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class DialpadModelTest {
  private val placed = mutableListOf<String>()
  private val toned = mutableListOf<String>()
  private val scope = TestScope()
  private val tones =
    object : KeyTones {
      override fun start(key: Char) {
        toned += "on $key"
      }

      override fun stop() {
        toned += "off"
      }
    }
  private val codes =
    object : DialerCodes {
      val sent = mutableListOf<String>()

      override fun secret(code: String) {
        sent += code
      }

      override fun deviceIds() = listOf("356938035643809")
    }
  private val model =
    DialpadModel(placed::add, { "+31612345678" }, tones, { keys -> keys.map { emptyList() } }, { it == "112" }, codes, scope) { key ->
      "+31600000002".takeIf {
        key ==
          '2'
      }
    }

  @Test
  fun `a dialled number is called, and the field is empty after it`() {
    "0612".forEach(model::press)
    model.call()
    assertEquals(listOf("0612"), placed)
    assertEquals("", model.state.value.text)
  }

  @Test
  fun `call with nothing dialled brings back the last number called, without calling it`() {
    model.call()
    scope.runCurrent()
    assertEquals("+31612345678", model.state.value.text)
    assertEquals(emptyList<String>(), placed)
  }

  @Test
  fun `an emergency number is told as it is typed, and only once it is whole`() {
    val told = mutableListOf<Boolean>()
    scope.launch { model.emergency.collect(told::add) }
    scope.runCurrent()
    "112".forEach {
      model.press(it)
      scope.runCurrent()
    }
    model.press('3')
    scope.runCurrent()
    assertEquals(listOf(false, true, false), told)
    scope.cancel()
  }

  @Test
  fun `a key sounds while it is held`() {
    model.press('5')
    model.release()
    assertEquals(listOf("on 5", "off"), toned)
  }

  @Test
  fun `a tel link replaces what was dialled`() {
    model.press('9')
    model.fill("tel:+31 20 555 0101".removePrefix("tel:"))
    assertEquals("+31205550101", model.state.value.text)
  }

  @Test
  fun `a secret code typed whole goes to the phone's apps at once, and the field empties`() {
    "*#*#4636#*#*".forEach(model::press)

    assertEquals(listOf("4636"), codes.sent)
    assertEquals("", model.state.value.text)
  }

  @Test
  fun `star hash zero six hash shows the IMEIs`() {
    "*#06#".forEach(model::press)

    assertEquals(listOf("356938035643809"), model.deviceIds.ids.value)
  }

  @Test
  fun `a pause and a wait go after the number, never first`() {
    model.mark(',')
    "123".forEach(model::press)
    model.mark(',')
    model.mark(';')

    assertEquals("123,;", model.state.value.text)
  }

  @Test
  fun `a long press on a key with a number calls it, and takes back the digit it typed`() {
    model.press('2')
    model.speedDial('2')

    assertEquals(listOf("+31600000002"), placed)
    assertEquals("", model.state.value.text)
  }

  @Test
  fun `a long press amid a number, or on a key without one, only types the digit`() {
    model.press('3')
    model.speedDial('3')
    "12".forEach(model::press)
    model.speedDial('2')

    assertEquals(emptyList<String>(), placed)
    assertEquals("312", model.state.value.text)
  }
}
