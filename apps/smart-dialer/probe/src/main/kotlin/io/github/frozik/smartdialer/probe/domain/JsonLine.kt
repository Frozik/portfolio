package io.github.frozik.smartdialer.probe.domain

/** One flat JSON object on one line: the journal's values are only text, numbers and flags. */
object JsonLine {
  private const val FIRST_PRINTABLE = 0x20

  fun encode(fields: Map<String, Any>): String = fields.entries.joinToString(",", "{", "}") { (key, value) -> "${quote(key)}:${valueOf(value)}" }

  private fun valueOf(value: Any): String = when (value) {
    is String -> quote(value)
    is Boolean, is Int, is Long -> value.toString()
    else -> throw IllegalArgumentException("The journal has no place for ${value::class.simpleName}")
  }

  private fun quote(text: String): String = buildString {
    append('"')
    text.forEach { char ->
      when {
        char == '"' -> append("\\\"")
        char == '\\' -> append("\\\\")
        char.code < FIRST_PRINTABLE -> append("\\u%04x".format(char.code))
        else -> append(char)
      }
    }
    append('"')
  }
}
