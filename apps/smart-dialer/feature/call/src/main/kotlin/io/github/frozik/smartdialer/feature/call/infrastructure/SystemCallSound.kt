package io.github.frozik.smartdialer.feature.call.infrastructure

import android.content.Context
import android.media.AudioManager
import android.media.Ringtone
import android.media.RingtoneManager
import android.media.ToneGenerator
import android.os.Handler
import android.os.Looper
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.VibratorManager
import android.provider.Settings
import io.github.frozik.smartdialer.feature.call.application.CallSound
import io.github.frozik.smartdialer.feature.call.domain.RingSound

private val RING_PATTERN_MS = longArrayOf(0, 1_000, 1_000)
private const val REPEAT_FROM = 1

/** How long a ringing call waits for its prepared player before the system's ringtone plays instead. */
private const val PLAYER_GRACE_MS = 500L

/** Of the call's own volume: the tone must be heard over the conversation, not drown it. */
private const val WAITING_TONE_VOLUME = 80

/**
 * The phone's default ringtone and a ringing vibration, played from the bound in-call service — the
 * one place a background dialer may sound from. A call that rings before its player is ready starts
 * it once ready; only a player not ready within a short grace, or one that cannot read the ringtone,
 * gives way to the system's `Ringtone`. In the Do Not Disturb mode that mutes calls the ringtone
 * belongs to the call's notification, so nothing plays here. The ringing usage lets the system apply
 * the user's own «vibrate for calls» setting.
 */
class SystemCallSound(private val context: Context) : CallSound {
  private val main = Handler(Looper.getMainLooper())
  private val players = RingtonePlayers(context)
  private val vibrator = context.getSystemService(VibratorManager::class.java).defaultVibrator
  private var waitingTone: ToneGenerator? = null
  private var sounding: String? = null
  private var fallback: Ringtone? = null
  private var graceOver: Runnable? = null

  override fun prepare(callId: String, number: String?) = players.prepare(callId, number)

  override fun ring(callId: String, sound: RingSound) {
    sounding?.let(::stop)
    sounding = callId
    when (sound) {
      RingSound.SOUND -> {
        playRingtone(callId)
        vibrate()
      }

      RingSound.VIBRATE -> vibrate()

      RingSound.CALL_WAITING ->
        waitingTone = ToneGenerator(AudioManager.STREAM_VOICE_CALL, WAITING_TONE_VOLUME).apply { startTone(ToneGenerator.TONE_SUP_CALL_WAITING) }

      RingSound.MODE_C, RingSound.QUIET -> Unit
    }
  }

  override fun stop(callId: String) {
    if (sounding != callId) return
    players.forgetListener(callId)
    graceOver?.let(main::removeCallbacks)
    graceOver = null
    (players.readiness(callId) as? RingtonePlayers.Readiness.Ready)?.player?.takeIf { it.isPlaying }?.pause()
    fallback?.stop()
    fallback = null
    waitingTone?.release()
    waitingTone = null
    vibrator.cancel()
    sounding = null
  }

  override fun release(callId: String) {
    stop(callId)
    players.release(callId)
  }

  private fun playRingtone(callId: String) {
    when (val readiness = players.readiness(callId)) {
      is RingtonePlayers.Readiness.Ready -> readiness.player.start()
      RingtonePlayers.Readiness.Unavailable -> playFallback()
      RingtonePlayers.Readiness.Pending -> awaitPlayer(callId)
      RingtonePlayers.Readiness.Silenced -> Unit
    }
  }

  private fun awaitPlayer(callId: String) {
    val grace = Runnable {
      players.forgetListener(callId)
      graceOver = null
      playFallback()
    }
    graceOver = grace
    main.postDelayed(grace, PLAYER_GRACE_MS)
    players.onSettled(callId) { settled ->
      main.removeCallbacks(grace)
      graceOver = null
      when (settled) {
        is RingtonePlayers.Readiness.Ready -> settled.player.start()
        RingtonePlayers.Readiness.Silenced -> Unit
        RingtonePlayers.Readiness.Pending, RingtonePlayers.Readiness.Unavailable -> playFallback()
      }
    }
  }

  private fun playFallback() {
    fallback = RingtoneManager.getRingtone(context, Settings.System.DEFAULT_RINGTONE_URI)?.apply {
      audioAttributes = RINGING
      isLooping = true
      play()
    }
  }

  private fun vibrate() = vibrator.vibrate(VibrationEffect.createWaveform(RING_PATTERN_MS, REPEAT_FROM), VibrationAttributes.createForUsage(VibrationAttributes.USAGE_RINGTONE))
}
