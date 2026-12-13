package io.github.frozik.smartdialer.feature.call.infrastructure

import android.app.NotificationManager
import android.media.AudioManager
import android.telecom.Call
import android.telecom.PhoneAccountHandle
import android.telecom.PhoneAccountSuggestion
import android.telecom.TelecomManager
import android.telecom.VideoProfile
import io.github.frozik.smartdialer.feature.call.application.TelecomCall
import io.github.frozik.smartdialer.feature.call.domain.RingContext
import io.github.frozik.smartdialer.feature.call.domain.RingerMode

/** A Telecom call under its session's commands, read with the phone's ringing context at the moment. */
class TelecomCallAdapter(private val call: Call, private val notifications: NotificationManager, private val audio: AudioManager, private val telecom: TelecomManager) :
  TelecomCall {
  override fun ringContext(): RingContext {
    val extras = call.details.extras
    val filter = notifications.currentInterruptionFilter
    val zenOn = filter != NotificationManager.INTERRUPTION_FILTER_ALL && filter != NotificationManager.INTERRUPTION_FILTER_UNKNOWN
    return RingContext(
      silentRingingRequested = extras?.getBoolean(Call.EXTRA_SILENT_RINGING_REQUESTED) == true,
      suppressedByDnd = zenOn && extras?.getBoolean(Call.EXTRA_IS_SUPPRESSED_BY_DO_NOT_DISTURB) == true,
      dndMutesCalls = zenOn && zenMutesCalls(filter),
      ringerMode = ringerMode(),
    )
  }

  override fun reject(reply: String?) = if (reply == null) call.reject(Call.REJECT_REASON_UNWANTED) else call.reject(true, reply)

  override fun disconnect() = call.disconnect()

  override fun answer() = call.answer(VideoProfile.STATE_AUDIO_ONLY)

  override fun decline() = call.reject(false, null)

  override fun hold() = call.hold()

  override fun unhold() = call.unhold()

  override fun playDtmf(digit: Char) = call.playDtmfTone(digit)

  override fun stopDtmf() = call.stopDtmfTone()

  override fun replies(): List<String> = call.cannedTextResponses.orEmpty()

  override fun simChoices(): List<String> = accounts().map { handle -> telecom.getPhoneAccount(handle)?.label?.toString() ?: handle.id }

  override fun chooseSim(index: Int) {
    accounts().getOrNull(index)?.let { call.phoneAccountSelected(it, false) }
  }

  override fun merge() {
    if (call.details.can(Call.Details.CAPABILITY_MERGE_CONFERENCE)) call.mergeConference() else call.conferenceableCalls.firstOrNull()?.let(call::conference)
  }

  /** Telecom's suggestions, in its order; each names the SIM it suggests. */
  private fun accounts(): List<PhoneAccountHandle> =
    call.details.intentExtras?.getParcelableArrayList(Call.EXTRA_SUGGESTED_PHONE_ACCOUNTS, PhoneAccountSuggestion::class.java).orEmpty().map { it.phoneAccountHandle }

  /** Calls Do Not Disturb lets through still have their sound muted unless every caller and repeat caller may ring. */
  private fun zenMutesCalls(filter: Int): Boolean {
    if (filter != NotificationManager.INTERRUPTION_FILTER_PRIORITY) return true
    val categories = notifications.consolidatedNotificationPolicy.priorityCategories
    val ringing = NotificationManager.Policy.PRIORITY_CATEGORY_CALLS or NotificationManager.Policy.PRIORITY_CATEGORY_REPEAT_CALLERS
    return categories and ringing != ringing
  }

  private fun ringerMode(): RingerMode = when (audio.ringerMode) {
    AudioManager.RINGER_MODE_SILENT -> RingerMode.SILENT
    AudioManager.RINGER_MODE_VIBRATE -> RingerMode.VIBRATE
    else -> RingerMode.NORMAL
  }
}
