package io.github.frozik.smartdialer.feature.calllog.application

import io.github.frozik.smartdialer.feature.calllog.domain.CallLogEntry
import io.github.frozik.smartdialer.feature.calllog.domain.MissedNotice
import io.github.frozik.smartdialer.feature.calllog.domain.TelecomCount
import io.github.frozik.smartdialer.feature.calllog.domain.missedNoticeOf

/** The missed calls the user has not seen yet, as the call log marks them (`NEW`); the log's one writer of that mark. */
interface MissedCallsStore {
  suspend fun unseen(): List<CallLogEntry>

  suspend fun markSeen()
}

/** Posts or withdraws the missed-call notification. */
interface MissedNotifier {
  fun show(notice: MissedNotice)

  fun withdraw()
}

/** Whether the phone has been unlocked since it started: before that the call log is closed. */
fun interface UnlockState {
  fun unlocked(): Boolean
}

/**
 * The missed-call notification, derived from the log: Telecom's own count only says when to look
 * again. Before the first unlock the log is closed, and the count is all there is. Seeing the log
 * marks the missed calls seen and takes the notification away.
 */
class MissedCallsAlert(private val store: MissedCallsStore, private val notifier: MissedNotifier, private val unlock: UnlockState) {
  suspend fun refresh(told: TelecomCount? = null) {
    val notice =
      when {
        unlock.unlocked() -> missedNoticeOf(store.unseen())
        told != null -> missedNoticeOf(told)
        else -> return
      }
    if (notice == null) notifier.withdraw() else notifier.show(notice)
  }

  suspend fun seen() {
    store.markSeen()
    notifier.withdraw()
  }
}
