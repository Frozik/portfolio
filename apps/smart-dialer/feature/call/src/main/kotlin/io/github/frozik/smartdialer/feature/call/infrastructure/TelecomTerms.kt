package io.github.frozik.smartdialer.feature.call.infrastructure

import android.app.UiModeManager
import android.content.res.Configuration
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.telecom.Call
import android.telecom.DisconnectCause
import android.telecom.TelecomManager
import io.github.frozik.smartdialer.core.phone.EmergencyNumbers
import io.github.frozik.smartdialer.feature.call.application.CallDetails
import io.github.frozik.smartdialer.feature.call.application.Conference
import io.github.frozik.smartdialer.feature.call.domain.CallEvent
import io.github.frozik.smartdialer.feature.call.domain.EndCause
import io.github.frozik.smartdialer.feature.call.domain.IncomingFacts

private val HFP_TYPES = setOf(AudioDeviceInfo.TYPE_BLUETOOTH_SCO, AudioDeviceInfo.TYPE_BLE_HEADSET)
private val WIRED_HEADSET_TYPES = setOf(AudioDeviceInfo.TYPE_WIRED_HEADSET, AudioDeviceInfo.TYPE_USB_HEADSET)

/** How a call Telecom hands over starts its session. */
internal enum class CallStart {
  INCOMING,
  OUTGOING,
  ONGOING,
}

/** Only a call that rings now is screened; one Telecom hands over mid-conversation starts where it is. */
internal fun startOf(direction: Int, state: Int): CallStart = when {
  state == Call.STATE_RINGING || state == Call.STATE_SIMULATED_RINGING -> if (direction == Call.Details.DIRECTION_OUTGOING) CallStart.ONGOING else CallStart.INCOMING
  direction == Call.Details.DIRECTION_OUTGOING || state in DIALLING_STATES -> CallStart.OUTGOING
  else -> CallStart.ONGOING
}

private val DIALLING_STATES = setOf(Call.STATE_NEW, Call.STATE_DIALING, Call.STATE_CONNECTING, Call.STATE_SELECT_PHONE_ACCOUNT, Call.STATE_PULLING_CALL)

internal fun endCauseOf(code: Int?): EndCause = when (code) {
  DisconnectCause.LOCAL -> EndCause.LOCAL
  DisconnectCause.REMOTE -> EndCause.REMOTE
  DisconnectCause.ERROR -> EndCause.ERROR
  DisconnectCause.MISSED -> EndCause.MISSED
  DisconnectCause.REJECTED -> EndCause.REJECTED
  DisconnectCause.CANCELED -> EndCause.CANCELED
  DisconnectCause.BUSY -> EndCause.BUSY
  DisconnectCause.ANSWERED_ELSEWHERE -> EndCause.ANSWERED_ELSEWHERE
  else -> EndCause.OTHER
}

/** What Telecom's move from [previous] to [state] means to the session, if anything. */
internal fun eventOf(previous: Int?, state: Int, end: () -> EndCause): CallEvent? = when (state) {
  Call.STATE_ACTIVE -> CallEvent.TelecomActive
  Call.STATE_HOLDING -> CallEvent.TelecomHolding
  Call.STATE_DISCONNECTING -> CallEvent.TelecomDisconnecting
  Call.STATE_DISCONNECTED -> CallEvent.TelecomDisconnected(end())
  Call.STATE_DIALING, Call.STATE_CONNECTING, Call.STATE_PULLING_CALL -> CallEvent.AccountSelected.takeIf { previous == Call.STATE_SELECT_PHONE_ACCOUNT }
  else -> null
}

internal fun detailsOf(call: Call): CallDetails {
  val details = call.details
  return CallDetails(
    number = details.handle?.schemeSpecificPart?.takeIf { details.handlePresentation == TelecomManager.PRESENTATION_ALLOWED && it.isNotBlank() },
    nameKnown = !details.callerDisplayName.isNullOrBlank(),
    name =
    details.contactDisplayName?.takeIf { it.isNotBlank() }
      ?: details.callerDisplayName?.takeIf { it.isNotBlank() && details.callerDisplayNamePresentation == TelecomManager.PRESENTATION_ALLOWED },
    callerName = details.callerDisplayName?.takeIf { it.isNotBlank() && details.callerDisplayNamePresentation != TelecomManager.PRESENTATION_RESTRICTED },
    connectedAtWallMs = details.connectTimeMillis.takeIf { it > 0 },
    canHold = details.can(Call.Details.CAPABILITY_HOLD),
    canMerge = details.can(Call.Details.CAPABILITY_MERGE_CONFERENCE) || call.conferenceableCalls.isNotEmpty(),
    conference =
    when {
      details.hasProperty(Call.Details.PROPERTY_CONFERENCE) -> Conference.HOST
      call.parent != null -> Conference.MEMBER
      else -> Conference.NONE
    },
  )
}

internal fun incomingFacts(call: Call, audio: AudioManager, uiMode: UiModeManager, emergency: EmergencyNumbers): IncomingFacts {
  val details = call.details
  val outputs = audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS).map { it.type }
  val inputs = audio.getDevices(AudioManager.GET_DEVICES_INPUTS).map { it.type }
  val shown = detailsOf(call)
  return IncomingFacts(
    number = shown.number,
    nameKnown = shown.nameKnown,
    callerName = shown.callerName,
    nameHidden = details.callerDisplayNamePresentation == TelecomManager.PRESENTATION_RESTRICTED,
    hfpConnected = outputs.any { it in HFP_TYPES },
    wiredHeadset = inputs.any { it in WIRED_HEADSET_TYPES },
    carMode = uiMode.currentModeType == Configuration.UI_MODE_TYPE_CAR,
    emergencyCallbackMode = details.hasProperty(Call.Details.PROPERTY_EMERGENCY_CALLBACK_MODE),
    networkEmergency = details.hasProperty(Call.Details.PROPERTY_NETWORK_IDENTIFIED_EMERGENCY_CALL),
    emergencyNumber = shown.number?.let(emergency::isEmergency) == true,
    createdWallMs = details.creationTimeMillis,
  )
}
