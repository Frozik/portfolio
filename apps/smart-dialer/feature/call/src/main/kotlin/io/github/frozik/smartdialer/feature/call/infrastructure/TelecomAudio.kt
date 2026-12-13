package io.github.frozik.smartdialer.feature.call.infrastructure

import android.os.OutcomeReceiver
import android.telecom.CallEndpoint
import android.telecom.CallEndpointException
import android.telecom.InCallService
import android.util.Log
import io.github.frozik.smartdialer.feature.call.application.AudioControl
import io.github.frozik.smartdialer.feature.call.application.AudioRoute

internal fun routeOf(type: Int): AudioRoute = when (type) {
  CallEndpoint.TYPE_EARPIECE -> AudioRoute.EARPIECE
  CallEndpoint.TYPE_SPEAKER -> AudioRoute.SPEAKER
  CallEndpoint.TYPE_WIRED_HEADSET -> AudioRoute.WIRED
  CallEndpoint.TYPE_BLUETOOTH -> AudioRoute.BLUETOOTH
  else -> AudioRoute.OTHER
}

/** The bound service's grip on the calls' sound: Telecom names the endpoints, the service asks for one. */
internal class TelecomAudioControl(private val service: InCallService, private val endpoints: () -> List<CallEndpoint>) : AudioControl {
  override fun mute(on: Boolean) = service.setMuted(on)

  override fun route(to: AudioRoute) {
    val endpoint = endpoints().firstOrNull { routeOf(it.endpointType) == to } ?: return
    service.requestCallEndpointChange(
      endpoint,
      service.mainExecutor,
      object : OutcomeReceiver<Void, CallEndpointException> {
        override fun onResult(result: Void?) = Unit

        override fun onError(error: CallEndpointException) {
          Log.w(LOG_TAG, "Telecom refused the sound route $to", error)
        }
      },
    )
  }
}
