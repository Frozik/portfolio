package io.github.frozik.smartdialer.probe.infrastructure

import android.os.Bundle
import android.telecom.Call
import android.telecom.TelecomManager
import io.github.frozik.smartdialer.probe.domain.CallReading
import io.github.frozik.smartdialer.probe.domain.ExtraEntry

/** Android's keys, spelled out: the constants are newer than the probe's lowest Android or hidden. */
private const val EXTRA_ASSERTED_DISPLAY_NAME = "android.telecom.extra.ASSERTED_DISPLAY_NAME"
private const val EXTRA_IS_BUSINESS_CALL = "android.telecom.extra.IS_BUSINESS_CALL"
private const val EXTRA_SIP_INVITE = "android.telecom.extra.SIP_INVITE"

internal fun Call.Details.reading(): CallReading {
  val extras = extras ?: Bundle.EMPTY
  return CallReading(
    number = handle?.schemeSpecificPart,
    numberPresentation = handlePresentation,
    callerName = callerDisplayName,
    callerNamePresentation = callerDisplayNamePresentation,
    assertedName = extras.getString(EXTRA_ASSERTED_DISPLAY_NAME),
    contactName = contactDisplayName,
    businessCall = if (extras.containsKey(EXTRA_IS_BUSINESS_CALL)) extras.getBoolean(EXTRA_IS_BUSINESS_CALL) else null,
    numberVerification = callerNumberVerificationStatus,
    networkType = if (extras.containsKey(TelecomManager.EXTRA_CALL_NETWORK_TYPE)) extras.getInt(TelecomManager.EXTRA_CALL_NETWORK_TYPE) else null,
    sipInvite = extras.getString(EXTRA_SIP_INVITE),
    extras = extras.keySet().map { key -> extras.getString(key).let { text -> ExtraEntry(key, if (text == null) "value" else "text", text?.length) } },
  )
}
