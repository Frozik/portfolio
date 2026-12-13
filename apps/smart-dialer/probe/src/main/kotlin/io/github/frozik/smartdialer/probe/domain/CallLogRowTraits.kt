package io.github.frozik.smartdialer.probe.domain

/** Columns whose text has letters but never a caller's name: places, labels, ids, links. */
private val NOT_NAMES =
  setOf(
    "countryiso",
    "geocoded_location",
    "location",
    "numberlabel",
    "subject",
    "transcription",
    "subscription_component_name",
    "subscription_id",
    "phone_account_address",
    "virtual_call_id",
    "photo_uri",
    "lookup_uri",
    "composer_photo_uri",
    "voicemail_uri",
    "number",
    "formatted_number",
    "normalized_number",
    "matched_number",
    "post_dial_digits",
    "via_number",
  )

private val LETTER = Regex("\\p{L}")

/**
 * The call-log row of a call as the journal keeps it: which columns hold a name — every column is
 * looked at, so a maker's own one shows too — and each name's traits.
 */
object CallLogRowTraits {
  fun of(row: Map<String, String?>, number: String?, salt: ByteArray): Map<String, Any> {
    val names = row.filter { (column, value) -> column !in NOT_NAMES && value != null && LETTER.containsMatchIn(value) }.keys.sorted()
    val fields = linkedMapOf<String, Any>("cols" to names.joinToString(","))
    names.forEach { column -> fields += NameTrait.of(row[column], number, salt).fields(column) }
    row["type"]?.let { fields["type"] = it }
    row["presentation"]?.let { fields["presentation"] = it }
    row["is_business_call"]?.let { fields["is_business_call"] = it }
    return fields
  }
}
