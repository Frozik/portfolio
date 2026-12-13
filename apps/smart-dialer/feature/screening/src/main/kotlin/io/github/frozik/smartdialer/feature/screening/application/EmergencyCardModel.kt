package io.github.frozik.smartdialer.feature.screening.application

import io.github.frozik.smartdialer.feature.screening.domain.EmergencyCard
import io.github.frozik.smartdialer.feature.screening.domain.EmergencyWindow
import io.github.frozik.smartdialer.feature.screening.domain.OtherScreener
import io.github.frozik.smartdialer.feature.screening.domain.PhoneMoment
import io.github.frozik.smartdialer.feature.screening.domain.emergencyCardOf
import io.github.frozik.smartdialer.feature.screening.domain.windowAt
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.transformLatest
import kotlinx.coroutines.launch

/** What the warning card reads: the last emergency call, the clocks, the operator's window, the other screening apps. */
interface EmergencyFacts {
  /** The last emergency call's moment, then each new one. */
  fun marks(): Flow<PhoneMoment?>

  fun now(): PhoneMoment

  /** The operator's window in seconds; null when it cannot be read. */
  suspend fun carrierSeconds(): Int?

  suspend fun otherScreeners(): List<OtherScreener>
}

/** Which emergency call the user hid the card for: a new call brings it back. */
interface CardDismissals {
  suspend fun hiddenFor(): Long?

  suspend fun hide(markWallMs: Long)
}

/** The card «You made an emergency call» while another app's filter may reject the callback; it leaves when the window closes. */
class EmergencyCardModel(private val facts: EmergencyFacts, private val dismissals: CardDismissals, private val scope: CoroutineScope) {
  private val hidden = MutableStateFlow<Long?>(null)

  @OptIn(ExperimentalCoroutinesApi::class)
  val card: Flow<EmergencyCard?> =
    combine(
      facts.marks(),
      flow {
        emit(dismissals.hiddenFor())
        emitAll(hidden.filterNotNull())
      },
    ) { mark, hiddenFor -> mark to hiddenFor }
      .transformLatest { (mark, hiddenFor) ->
        val window = windowAt(facts.now(), mark, facts.carrierSeconds())
        val card = emergencyCardOf(window, mark, facts.otherScreeners(), hiddenFor)
        emit(card)
        val remainingMs = (window as? EmergencyWindow.Open)?.remainingMs
        if (card != null && remainingMs != null) {
          delay(remainingMs)
          emit(null)
        }
      }

  fun hide(card: EmergencyCard) {
    hidden.value = card.markWallMs
    scope.launch { dismissals.hide(card.markWallMs) }
  }
}
