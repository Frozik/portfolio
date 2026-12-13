package io.github.frozik.smartdialer.feature.call.infrastructure

import android.app.NotificationManager
import android.app.UiModeManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.media.AudioManager
import android.os.Build
import android.telecom.Call
import android.telecom.CallEndpoint
import android.telecom.InCallService
import android.telecom.TelecomManager
import android.util.Log
import io.github.frozik.smartdialer.core.phone.TelephonyEmergencyNumbers
import io.github.frozik.smartdialer.feature.call.application.CallAudio
import io.github.frozik.smartdialer.feature.call.application.CallNotice
import io.github.frozik.smartdialer.feature.call.application.CallSessions
import io.github.frozik.smartdialer.feature.call.application.UnscreenedStart
import io.github.frozik.smartdialer.feature.call.application.noticeOf
import io.github.frozik.smartdialer.feature.call.domain.CallEvent
import io.github.frozik.smartdialer.feature.call.domain.EndCause
import io.github.frozik.smartdialer.feature.call.domain.SessionPhase
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import java.util.UUID

/** The process's call sessions, handed in by the app's composition root before Telecom binds the service. */
interface CallSessionsOwner {
  val callSessions: CallSessions

  val callAudio: CallAudio

  /** The screen a ringing call's full-screen intent and the notification open. */
  val callScreen: Intent

  /** Whether turning the phone face down silences a ringing call: the user's setting. */
  fun faceDownSilences(): Boolean

  /** Whether a busy or failed outgoing call is tried again: the user's setting. */
  fun autoRedials(): Boolean
}

/**
 * The dialer's in-call service: Telecom binds it to every call once the app holds the dialer role.
 * It only turns Telecom's callbacks into session events; the sessions decide what happens.
 */
class DialerInCallService : InCallService() {
  private val watched = mutableMapOf<Call, Watched>()
  private val owner get() = application as CallSessionsOwner
  private val sessions get() = owner.callSessions
  private val scope = MainScope()
  private lateinit var notifications: CallNotifications
  private var endpoints = emptyList<CallEndpoint>()
  private val emergencyNumbers by lazy { TelephonyEmergencyNumbers(this) }

  private val ringContext =
    object : BroadcastReceiver() {
      override fun onReceive(context: Context, intent: Intent) = sessions.ringContextChanged()
    }

  /** Telecom keeps its own call ids hidden from apps: each call gets one of the dialer's. */
  private class Watched(val id: String, val callback: Call.Callback, var state: Int)

  override fun onCreate() {
    super.onCreate()
    val changes =
      IntentFilter().apply {
        addAction(NotificationManager.ACTION_INTERRUPTION_FILTER_CHANGED)
        addAction(
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            NotificationManager.ACTION_CONSOLIDATED_NOTIFICATION_POLICY_CHANGED
          } else {
            NotificationManager.ACTION_NOTIFICATION_POLICY_CHANGED
          },
        )
        addAction(AudioManager.RINGER_MODE_CHANGED_ACTION)
      }
    registerReceiver(ringContext, changes, RECEIVER_NOT_EXPORTED)
    notifications = CallNotifications(this, owner.callScreen).also(CallNotifications::ensureChannels)
    scope.launch { sessions.calls.map(::noticeOf).distinctUntilChanged().collect(::show) }
    owner.callAudio.control = TelecomAudioControl(this) { endpoints }
    val faceDown = FaceDownSilencer(this) { sessions.everyCall(CallEvent.SilenceRinger) }
    scope.launch {
      sessions.calls.map { calls ->
        calls.any { it.phase is SessionPhase.Ringing }
      }.distinctUntilChanged().collect { ringing -> faceDown.watch(ringing && owner.faceDownSilences()) }
    }
  }

  override fun onDestroy() {
    owner.callAudio.control = null
    scope.cancel()
    unregisterReceiver(ringContext)
    super.onDestroy()
  }

  override fun onCallAdded(call: Call) {
    val id = UUID.randomUUID().toString()
    val callback =
      object : Call.Callback() {
        override fun onStateChanged(call: Call, state: Int) = changed(call, state)

        override fun onDetailsChanged(call: Call, details: Call.Details) = refresh(call)

        override fun onConferenceableCallsChanged(call: Call, conferenceableCalls: List<Call>) = refresh(call)

        override fun onParentChanged(call: Call, parent: Call?) = refresh(call)
      }
    val details = call.details
    watched[call] = Watched(id, callback, details.state)
    call.registerCallback(callback)
    val audio = getSystemService(AudioManager::class.java)
    val telecom = TelecomCallAdapter(call, getSystemService(NotificationManager::class.java), audio, getSystemService(TelecomManager::class.java))
    when (startOf(details.callDirection, details.state)) {
      CallStart.INCOMING -> sessions.incoming(id, telecom, incomingFacts(call, audio, getSystemService(UiModeManager::class.java), emergencyNumbers))

      CallStart.OUTGOING -> {
        sessions.unscreened(id, telecom, detailsOf(call), if (details.state == Call.STATE_SELECT_PHONE_ACCOUNT) UnscreenedStart.CHOOSING_SIM else UnscreenedStart.DIALLING)
        startActivity(owner.callScreen)
      }

      CallStart.ONGOING -> sessions.unscreened(id, telecom, detailsOf(call), UnscreenedStart.TALKING)
    }
    eventOf(null, details.state) { endOf(call) }?.let { sessions.on(id, it) }
  }

  override fun onCallRemoved(call: Call) {
    redialAfter(call.details)
    val gone = watched.remove(call) ?: return
    call.unregisterCallback(gone.callback)
    sessions.on(gone.id, CallEvent.TelecomDisconnected(endOf(call)))
  }

  /** An outgoing call nobody answered may be tried again; one answered or hung up by the user ends the redial. */
  private fun redialAfter(details: Call.Details) {
    if (details.callDirection != Call.Details.DIRECTION_OUTGOING || !owner.autoRedials()) return
    val redial = AutoRedial(this)
    val number = details.handle
    if (details.connectTimeMillis > 0 || number == null) redial.cancel() else redial.unanswered(number, details.disconnectCause.code)
  }

  override fun onSilenceRinger() = sessions.everyCall(CallEvent.SilenceRinger)

  override fun onMuteStateChanged(isMuted: Boolean) = owner.callAudio.changed { it.copy(muted = isMuted) }

  override fun onCallEndpointChanged(callEndpoint: CallEndpoint) = owner.callAudio.changed { it.copy(route = routeOf(callEndpoint.endpointType)) }

  override fun onAvailableCallEndpointsChanged(availableEndpoints: List<CallEndpoint>) {
    endpoints = availableEndpoints
    owner.callAudio.changed { view -> view.copy(routes = availableEndpoints.map { routeOf(it.endpointType) }.toSet()) }
  }

  override fun onUnbind(intent: Intent?): Boolean {
    sessions.everyCall(CallEvent.HandedOff(EndCause.OTHER))
    return super.onUnbind(intent)
  }

  /** One notification for every call, posted as the foreground service's: a call style needs either. */
  private fun show(notice: CallNotice?) {
    if (notice == null) {
      stopForeground(STOP_FOREGROUND_REMOVE)
      getSystemService(NotificationManager::class.java).cancel(CALL_NOTICE_ID)
      return
    }
    try {
      startForeground(CALL_NOTICE_ID, notifications.build(notice), ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL)
    } catch (refused: IllegalArgumentException) {
      showPlain(notice, refused)
    } catch (refused: IllegalStateException) {
      showPlain(notice, refused)
    } catch (refused: SecurityException) {
      showPlain(notice, refused)
    }
  }

  private fun showPlain(notice: CallNotice, refused: Exception) {
    Log.w(LOG_TAG, "the call notification was refused as a foreground one; posting it plain", refused)
    getSystemService(NotificationManager::class.java).notify(CALL_NOTICE_ID, notifications.build(notice, callStyle = false))
  }

  private fun refresh(call: Call) {
    watched[call]?.let { sessions.details(it.id, detailsOf(call)) }
  }

  private fun endOf(call: Call) = endCauseOf(call.details.disconnectCause?.code)

  private fun changed(call: Call, state: Int) {
    val seen = watched[call] ?: return
    val event = eventOf(seen.state, state) { endOf(call) }
    seen.state = state
    event?.let { sessions.on(seen.id, it) }
  }
}
