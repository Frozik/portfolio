package io.github.frozik.smartdialer.probe.domain

/** One extra of the call's details: its key, the type of its value and, for text, its length. */
data class ExtraEntry(val key: String, val type: String, val length: Int?)

/** What a call's details showed at one moment, as Telecom handed them to the probe. */
data class CallReading(
  val number: String?,
  val numberPresentation: Int,
  val callerName: String?,
  val callerNamePresentation: Int,
  val assertedName: String?,
  val contactName: String?,
  val businessCall: Boolean?,
  val numberVerification: Int,
  val networkType: Int?,
  val sipInvite: String?,
  val extras: List<ExtraEntry>,
)
