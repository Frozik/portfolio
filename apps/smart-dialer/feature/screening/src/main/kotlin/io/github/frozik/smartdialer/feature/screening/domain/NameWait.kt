package io.github.frozik.smartdialer.feature.screening.domain

/** How long a call is held for the network's name when a rule weighs names: the setting's default until the probe measures it. */
const val NAME_BUDGET_MS = 2_000L

/** The longest an incoming call stays silent from the moment the network created it, whatever the budget. */
const val SILENCE_LIMIT_MS = 3_000L

/** A creation time further back than this is a clock that moved, not a slow start. */
private const val LAG_CAP_MS = 5_000L

/** What the filter knows of an incoming call as it decides. */
data class ScreenedCall(
  /** Null when the network hides it. */
  val number: String?,
  val nameKnown: Boolean,
  val nameHidden: Boolean,
  /** The network's display name, when it is already there. */
  val callerName: String? = null,
  /** A Bluetooth headset or a car: it rings the call by itself, at once. */
  val hfpConnected: Boolean,
  /** A wired headset with a microphone: its button answers a ringing call. */
  val wiredHeadset: Boolean,
  val carMode: Boolean,
  val emergencyCallbackMode: Boolean,
  /** Another call lives: its second-line tone is never held back. */
  val secondCall: Boolean,
  val createdWallMs: Long,
)

/**
 * Whether waiting for the caller's name can do anything but harm: the name is still to come, nothing
 * rings the call past the dialer, and no one would miss its ring.
 */
fun mayWaitForName(call: ScreenedCall): Boolean =
  !call.nameKnown && !call.nameHidden && !call.hfpConnected && !call.wiredHeadset && !call.carMode && !call.emergencyCallbackMode && !call.secondCall

/** Whether «one ring» may hold the call: nothing rings it past the dialer, and it is the only call. */
fun mayHoldOnce(call: ScreenedCall): Boolean = !call.hfpConnected && !call.carMode && !call.emergencyCallbackMode && !call.secondCall

/**
 * When the wait for the name ends, on the monotonic clock: the budget from now, but never past the
 * silence limit counted from the call's creation. The creation time is on the wall clock, which the
 * network moves, so it is read once, here, as a lag clamped to a sane range.
 */
fun nameDeadline(nowElapsedMs: Long, nowWallMs: Long, createdWallMs: Long, budgetMs: Long): Long {
  val lagMs = (nowWallMs - createdWallMs).coerceIn(0, LAG_CAP_MS)
  return nowElapsedMs + minOf(budgetMs, SILENCE_LIMIT_MS - lagMs).coerceAtLeast(0)
}

/** What the filter says about a call. */
sealed interface Screening {
  data object Ring : Screening

  /** The rules turn the caller away, but another app's first stage let the call through: it comes without a sound. */
  data object Silence : Screening

  /** The rules turn the caller away, and no other app's filter weighed the call: the call path rejects it. */
  data object Reject : Screening

  /** Silent until the name comes or [deadlineElapsedMs] passes; [debug] — a test build's hold, not a rule. */
  data class WaitForName(val deadlineElapsedMs: Long, val debug: Boolean) : Screening
}
