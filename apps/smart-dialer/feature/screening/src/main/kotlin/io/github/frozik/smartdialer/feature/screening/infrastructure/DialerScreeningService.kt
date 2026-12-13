package io.github.frozik.smartdialer.feature.screening.infrastructure

import android.os.SystemClock
import android.telecom.Call
import android.telecom.CallScreeningService
import io.github.frozik.smartdialer.feature.screening.application.ScreeningOwner
import io.github.frozik.smartdialer.feature.screening.domain.FirstStage
import io.github.frozik.smartdialer.feature.screening.domain.LedgerEnd
import io.github.frozik.smartdialer.feature.screening.domain.LedgerEntry
import io.github.frozik.smartdialer.feature.screening.domain.LedgerVerdict
import io.github.frozik.smartdialer.feature.screening.domain.ScreeningOutcome

/**
 * The first stage, by number, once the user gives the dialer the screening role: the call is turned
 * away before it rings anywhere, or let through to the second stage in the call path. Every
 * rejection is journalled — the evidence a repeat call is judged by.
 */
class DialerScreeningService : CallScreeningService() {
  private val owner get() = application as ScreeningOwner

  override fun onScreenCall(details: Call.Details) {
    if (details.callDirection != Call.Details.DIRECTION_INCOMING) {
      respondToCall(details, CallResponse.Builder().build())
      return
    }
    val number = details.handle?.schemeSpecificPart
    val started = SystemClock.elapsedRealtime()
    val judgement = owner.filterRules.judge(number, name = null)
    val reject = judgement != null && !judgement.letsThrough
    respondToCall(
      details,
      CallResponse.Builder().setDisallowCall(reject).setRejectCall(reject).setSkipCallLog(false).setSkipNotification(reject).build(),
    )
    if (reject) {
      owner.autoReply.after(number, judgement)
      owner.rejections.rejected()
      owner.screeningLedger.record(
        LedgerEntry(
          creationTimeMs = details.creationTimeMillis,
          number = number,
          verdict = LedgerVerdict.REJECT,
          bypass = null,
          firstStage = FirstStage.OURS,
          beforeUnlock = false,
          nameWaitMs = SystemClock.elapsedRealtime() - started,
          outcome = ScreeningOutcome(ringMs = null, hfpRang = false, answeredWhileWaiting = false, end = LedgerEnd.REJECTED, handedOff = false),
          groupId = judgement.groupId,
        ),
      )
    }
    owner.refreshRules()
  }
}
