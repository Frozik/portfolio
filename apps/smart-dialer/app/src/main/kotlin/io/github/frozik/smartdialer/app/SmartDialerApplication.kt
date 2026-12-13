package io.github.frozik.smartdialer.app

import android.app.Application
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.os.StrictMode
import io.github.frozik.smartdialer.feature.call.application.CallAudio
import io.github.frozik.smartdialer.feature.call.application.CallSessions
import io.github.frozik.smartdialer.feature.call.application.CallerFaces
import io.github.frozik.smartdialer.feature.call.infrastructure.CallSessionsOwner
import io.github.frozik.smartdialer.feature.call.infrastructure.installCallCrashGuard
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenHost
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenLook
import io.github.frozik.smartdialer.feature.call.presentation.InCallActivity
import io.github.frozik.smartdialer.feature.calllog.application.MissedCallsAlert
import io.github.frozik.smartdialer.feature.calllog.infrastructure.MissedCallsOwner
import io.github.frozik.smartdialer.feature.screening.application.AutoReply
import io.github.frozik.smartdialer.feature.screening.application.FilterRules
import io.github.frozik.smartdialer.feature.screening.application.RejectionNotifier
import io.github.frozik.smartdialer.feature.screening.application.ScreeningLedger
import io.github.frozik.smartdialer.feature.screening.application.ScreeningOwner

class SmartDialerApplication :
  Application(),
  CallSessionsOwner,
  CallScreenHost,
  MissedCallsOwner,
  ScreeningOwner {
  val graph by lazy { AppGraph(this) }

  override fun onCreate() {
    super.onCreate()
    if (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0) watchDirectBoot()
    installCallCrashGuard(callsLive = { graph.callsLive() }, journal = { graph.diagnostics })
  }

  /** The test builds log every reach for data that stays closed until the first unlock: the e2e test looks for such lines. */
  private fun watchDirectBoot() = StrictMode.setVmPolicy(
    StrictMode.VmPolicy.Builder()
      .detectCredentialProtectedWhileLocked()
      .detectImplicitDirectBoot()
      .penaltyLog()
      .build(),
  )

  override val callSessions: CallSessions get() = graph.callSessions

  override val callAudio: CallAudio get() = graph.callAudio

  override val callerFaces: CallerFaces get() = graph.callerFaces

  override val callScreen: Intent get() = Intent(this, InCallActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

  override val missedCalls: MissedCallsAlert get() = graph.missedCalls

  override fun faceDownSilences(): Boolean = graph.faceDownSilences

  override fun autoRedials(): Boolean = graph.autoRedials

  override val filterRules: FilterRules get() = graph.filterRules

  override val screeningLedger: ScreeningLedger get() = graph.screeningLedger

  override fun refreshRules() = graph.refreshRules()

  override val autoReply: AutoReply get() = graph.autoReply

  override val rejections: RejectionNotifier get() = graph.rejections

  override suspend fun callScreenLook(): CallScreenLook = graph.callScreenLook()

  override fun addCall() {
    startActivity(Intent(Intent.ACTION_DIAL).setClass(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }
}
