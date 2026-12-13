package io.github.frozik.smartdialer.probe.domain

import io.github.frozik.callfilter.domain.NameNormalizer
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

/** What the journal keeps of a name instead of the name itself. */
sealed interface NameTrait {
  data object Absent : NameTrait

  data object Empty : NameTrait

  /**
   * [tag] is a keyed hash of the normalized name: equal tags mean the same name, and without the
   * device's salt no dictionary turns a tag back into a name.
   */
  data class Present(val length: Int, val classes: String, val numberLike: Boolean, val equalsNumber: Boolean, val tag: String) : NameTrait

  fun fields(source: String): Map<String, Any> = when (this) {
    Absent -> mapOf(source to "absent")

    Empty -> mapOf(source to "empty")

    is Present ->
      mapOf(
        source to "present",
        "$source.len" to length,
        "$source.cls" to classes,
        "$source.num" to numberLike,
        "$source.eqnum" to equalsNumber,
        "$source.tag" to tag,
      )
  }

  companion object {
    private const val TAG_HEX_LENGTH = 8
    private const val HMAC = "HmacSHA256"
    private val NUMBER_PUNCTUATION = Regex("[+\\-() ]")
    private val DIGITS_ONLY = Regex("\\d+")

    fun of(name: String?, callNumber: String?, salt: ByteArray): NameTrait {
      if (name == null) return Absent
      if (name.isBlank()) return Empty
      val digits = name.replace(NUMBER_PUNCTUATION, "")
      val numberDigits = callNumber?.filter(Char::isDigit).orEmpty()
      return Present(
        length = name.codePointCount(0, name.length),
        classes = classesOf(name),
        numberLike = DIGITS_ONLY.matches(digits),
        equalsNumber = numberDigits.isNotEmpty() && name.filter(Char::isDigit) == numberDigits,
        tag = tagOf(name, salt),
      )
    }

    private fun tagOf(name: String, salt: ByteArray): String {
      val mac = Mac.getInstance(HMAC)
      mac.init(SecretKeySpec(salt, HMAC))
      val digest = mac.doFinal(NameNormalizer.normalize(name).toByteArray(Charsets.UTF_8))
      return digest.joinToString("") { "%02x".format(it) }.take(TAG_HEX_LENGTH)
    }

    private fun classesOf(name: String): String {
      val found = name.codePoints().toArray().map(CharacterClass::of).toSet()
      return CharacterClass.entries.filter { it in found }.joinToString("") { it.letter }
    }
  }
}

private enum class CharacterClass(val letter: String) {
  LATIN("L"),
  CYRILLIC("C"),
  DIGIT("D"),
  SPACE_OR_MARK("S"),
  OTHER("O"),
  ;

  companion object {
    fun of(codePoint: Int): CharacterClass = when {
      Character.isDigit(codePoint) -> DIGIT
      Character.isLetter(codePoint) && Character.UnicodeScript.of(codePoint) == Character.UnicodeScript.LATIN -> LATIN
      Character.isLetter(codePoint) && Character.UnicodeScript.of(codePoint) == Character.UnicodeScript.CYRILLIC -> CYRILLIC
      Character.isLetter(codePoint) -> OTHER
      else -> SPACE_OR_MARK
    }
  }
}
