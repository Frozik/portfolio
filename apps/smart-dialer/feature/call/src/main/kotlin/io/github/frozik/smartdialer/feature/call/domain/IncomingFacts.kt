package io.github.frozik.smartdialer.feature.call.domain

/** What Telecom says about an incoming call the moment it reaches the dialer. */
data class IncomingFacts(
  /** Null when the network hides it. */
  val number: String?,
  val nameKnown: Boolean,
  /** The network's display name of the caller, when it already came and is not withheld. */
  val callerName: String? = null,
  val nameHidden: Boolean,
  /** A Bluetooth headset or a car: it rings the call by itself, at once. */
  val hfpConnected: Boolean,
  /** A wired headset with a microphone: its button answers a ringing call. */
  val wiredHeadset: Boolean,
  val carMode: Boolean,
  val emergencyCallbackMode: Boolean,
  /** The network marks the caller as emergency services. */
  val networkEmergency: Boolean,
  val emergencyNumber: Boolean,
  val createdWallMs: Long,
) {
  val numberShown get() = number != null
}
