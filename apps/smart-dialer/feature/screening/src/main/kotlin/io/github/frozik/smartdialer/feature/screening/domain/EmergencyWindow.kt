package io.github.frozik.smartdialer.feature.screening.domain

/** The operator's window when it cannot be read: Android's own default. */
const val DEFAULT_WINDOW_SEC = 7_200

/** The longest window an operator may set. */
private const val LONGEST_WINDOW_SEC = 604_800

private const val MS_IN_SEC = 1_000L

/** A moment on both of the phone's clocks, with the boot it belongs to. */
data class PhoneMoment(val wallMs: Long, val elapsedMs: Long, val bootCount: Int)

/** After an emergency call, emergency services may call back from any number: for a while, nothing may be filtered. */
sealed interface EmergencyWindow {
  data object Closed : EmergencyWindow

  /** Open for [remainingMs] more; null — until the user turns filtering back on. */
  data class Open(val remainingMs: Long?) : EmergencyWindow
}

/**
 * The window after the last emergency call [mark], [carrierSec] long as the operator sets it (null —
 * unread; below zero — until turned back on). Within the boot of the mark the time since boot
 * counts, so a clock the user moves changes nothing; after a reboot only the wall clock is left.
 */
fun windowAt(now: PhoneMoment, mark: PhoneMoment?, carrierSec: Int?): EmergencyWindow {
  if (mark == null) return EmergencyWindow.Closed
  val seconds = carrierSec ?: DEFAULT_WINDOW_SEC
  if (seconds < 0) return EmergencyWindow.Open(remainingMs = null)
  val passedMs = if (now.bootCount == mark.bootCount) now.elapsedMs - mark.elapsedMs else now.wallMs - mark.wallMs
  val remainingMs = minOf(seconds, LONGEST_WINDOW_SEC) * MS_IN_SEC - passedMs.coerceAtLeast(0)
  return if (remainingMs > 0) EmergencyWindow.Open(remainingMs) else EmergencyWindow.Closed
}

/** An app other than the dialer that may screen calls, and so may reject the callback from emergency services. */
data class OtherScreener(val name: String, val packageName: String, val launchable: Boolean)

/** What the warning card offers: the one screening app to open, or the system's choice of the default apps. */
sealed interface EmergencyCardAction {
  data class OpenApp(val app: OtherScreener) : EmergencyCardAction

  data object ChooseApp : EmergencyCardAction
}

/** The warning card while the window is open, as long as some other app may screen calls; the name only when the app is one. */
data class EmergencyCard(val markWallMs: Long, val appName: String?, val action: EmergencyCardAction)

/** The card for the window and the apps that may screen calls; none when nobody else screens, or once hidden for this mark. */
fun emergencyCardOf(window: EmergencyWindow, mark: PhoneMoment?, others: List<OtherScreener>, hiddenForMarkWallMs: Long?): EmergencyCard? {
  if (window == EmergencyWindow.Closed || mark == null || others.isEmpty()) return null
  if (hiddenForMarkWallMs == mark.wallMs) return null
  val single = others.singleOrNull()
  val action = if (single != null && single.launchable) EmergencyCardAction.OpenApp(single) else EmergencyCardAction.ChooseApp
  return EmergencyCard(mark.wallMs, single?.name, action)
}
