package io.github.frozik.smartdialer.feature.call.domain

/** Why an incoming call rings past the filter whatever it would say. */
enum class BypassReason {
  EMERGENCY_NUMBER,
  CALLBACK_MODE,
  NETWORK_EMERGENCY,
}

/** A call from an emergency number, or one the network marks as emergency services, is never held back. */
fun bypassFor(call: IncomingFacts): BypassReason? = when {
  call.networkEmergency -> BypassReason.NETWORK_EMERGENCY
  call.emergencyCallbackMode -> BypassReason.CALLBACK_MODE
  call.emergencyNumber -> BypassReason.EMERGENCY_NUMBER
  else -> null
}
