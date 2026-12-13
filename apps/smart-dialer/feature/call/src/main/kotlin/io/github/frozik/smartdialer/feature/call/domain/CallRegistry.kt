package io.github.frozik.smartdialer.feature.call.domain

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

/** Where a call is in its life, as far as the screens care. */
enum class CallPhase {
  RINGING,
  DIALING,
  ACTIVE,
  HOLDING,
  DISCONNECTED,
  OTHER,
}

/** A call the in-call service holds: Telecom's own id for it, its phase, and whether its number may be shown. */
data class TrackedCall(val id: String, val phase: CallPhase, val numberShown: Boolean)

/** Every call Telecom handed the dialer and has not taken back: one registry per process. */
class CallRegistry {
  private val held = MutableStateFlow<List<TrackedCall>>(emptyList())
  val calls: StateFlow<List<TrackedCall>> = held.asStateFlow()

  fun put(call: TrackedCall) = held.update { calls -> calls.filterNot { it.id == call.id } + call }

  fun remove(id: String) = held.update { calls -> calls.filterNot { it.id == id } }
}
