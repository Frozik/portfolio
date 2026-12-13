package io.github.frozik.smartdialer.feature.dialpad.domain

/** A contact's number the keys typed so far point to; [nameMatch] is the part of the name the keys spell. */
data class Suggestion(val contactId: Long, val name: String, val nameMatch: IntRange?, val label: String?, val number: String, val photo: String? = null)
