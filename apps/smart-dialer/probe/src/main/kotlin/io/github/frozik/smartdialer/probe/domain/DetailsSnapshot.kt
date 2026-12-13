package io.github.frozik.smartdialer.probe.domain

/**
 * The traits of a call's details the probe tracks. Telecom calls back on any change of the
 * details — volume, hold and the rest — so only a change of these is worth a line.
 */
@JvmInline
value class DetailsSnapshot(val fields: Map<String, Any>) {
  /** The fields that differ from [previous], a field gone included. */
  fun changedSince(previous: DetailsSnapshot): List<String> = (fields.keys + previous.fields.keys).filter { fields[it] != previous.fields[it] }.distinct().sorted()

  companion object {
    private const val ANDROID_PREFIX = "android."
    private val QUOTED_DISPLAY_NAME = Regex("^(From|P-Asserted-Identity)\\s*:\\s*\"[^\"]+\"", setOf(RegexOption.IGNORE_CASE, RegexOption.MULTILINE))

    fun of(reading: CallReading, salt: ByteArray): DetailsSnapshot {
      val fields = linkedMapOf<String, Any>()
      fields["num.pres"] = reading.numberPresentation
      fields += NameTrait.of(reading.callerName, reading.number, salt).fields("cdn")
      fields["cdn.pres"] = reading.callerNamePresentation
      fields += NameTrait.of(reading.assertedName, reading.number, salt).fields("adn")
      fields += NameTrait.of(reading.contactName, reading.number, salt).fields("contact")
      fields["biz"] = reading.businessCall?.toString() ?: "absent"
      fields["verstat"] = reading.numberVerification
      fields["net"] = reading.networkType ?: -1
      fields["sipinvite"] = sipInviteTrait(reading.sipInvite)
      fields["extras"] = describe(reading.extras)
      return DetailsSnapshot(fields)
    }

    /** The invite itself carries numbers and names: only whether a caller's display name rode in it. */
    private fun sipInviteTrait(invite: String?): String = when {
      invite == null -> "absent"
      QUOTED_DISPLAY_NAME.containsMatchIn(invite) -> "present+display-name"
      else -> "present"
    }

    /** Android's own keys by name; a maker's key with its type and length, so a name hidden there shows without its value. */
    private fun describe(extras: List<ExtraEntry>): String = extras
      .map { extra ->
        if (extra.key.startsWith(ANDROID_PREFIX)) extra.key else listOfNotNull(extra.key, extra.type, extra.length?.toString()).joinToString(":")
      }.sorted()
      .joinToString(",")
  }
}
