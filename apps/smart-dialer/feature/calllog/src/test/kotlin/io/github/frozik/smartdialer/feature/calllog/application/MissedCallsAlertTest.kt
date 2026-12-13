package io.github.frozik.smartdialer.feature.calllog.application

import io.github.frozik.smartdialer.feature.calllog.domain.CallKind
import io.github.frozik.smartdialer.feature.calllog.domain.CallLogEntry
import io.github.frozik.smartdialer.feature.calllog.domain.MissedNotice
import io.github.frozik.smartdialer.feature.calllog.domain.TelecomCount
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.Instant

class MissedCallsAlertTest {
  private var unseen = listOf(CallLogEntry(1, "+31600000001", null, CallKind.MISSED, Instant.EPOCH, 0, null))
  private val posted = mutableListOf<String>()
  private val store =
    object : MissedCallsStore {
      override suspend fun unseen() = unseen

      override suspend fun markSeen() {
        unseen = emptyList()
      }
    }
  private val notifier =
    object : MissedNotifier {
      override fun show(notice: MissedNotice) {
        posted += "show $notice"
      }

      override fun withdraw() {
        posted += "withdraw"
      }
    }
  private var unlocked = true
  private val alert = MissedCallsAlert(store, notifier) { unlocked }

  @Test
  fun `the notification follows the log's unseen missed calls, and seeing the log takes it away`() = runTest {
    alert.refresh()
    alert.seen()
    alert.refresh()
    assertEquals(listOf("show ${MissedNotice.One("+31600000001", null, 1)}", "withdraw", "withdraw"), posted)
  }

  @Test
  fun `before the first unlock Telecom's count is shown, and a word without it changes nothing`() = runTest {
    unlocked = false
    alert.refresh(TelecomCount(count = 3, number = null))
    alert.refresh()
    assertEquals(listOf("show ${MissedNotice.Several(3)}"), posted)
  }
}
