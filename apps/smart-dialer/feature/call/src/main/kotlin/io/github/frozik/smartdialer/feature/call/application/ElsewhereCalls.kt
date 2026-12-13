package io.github.frozik.smartdialer.feature.call.application

import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.transformLatest

/** A call the dialer just placed reaches its in-call service within this; until then it is not elsewhere. */
const val ELSEWHERE_SETTLE_MS = 500L

/** The phone's calls as Telecom counts them, the ones another dialer draws included. */
interface SystemCalls {
  /** Whether a call is on, now and at each change of the phone's call state; never in car mode, where the car shows it. */
  fun live(): Flow<Boolean>

  /** Brings the screen of the dialer that draws the call to the front. */
  fun open()
}

/**
 * A call that goes on in the phone's own dialer: an emergency call, which only that dialer draws,
 * or the dialer's own call it took over. The dialer has none of its own then, yet the user may
 * need the way back to it.
 */
class ElsewhereCalls(private val system: SystemCalls, private val ours: Flow<List<CallView>>) {
  @OptIn(ExperimentalCoroutinesApi::class)
  fun shown(): Flow<Boolean> = combine(system.live(), ours) { live, ours -> live && ours.isEmpty() }
    .distinctUntilChanged()
    .transformLatest { elsewhere ->
      if (elsewhere) delay(ELSEWHERE_SETTLE_MS)
      emit(elsewhere)
    }.distinctUntilChanged()

  fun open() = system.open()
}
