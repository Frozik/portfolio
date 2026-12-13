package io.github.frozik.smartdialer.feature.dialpad.infrastructure

import android.content.Context
import android.media.AudioManager
import android.media.ToneGenerator
import android.provider.Settings
import io.github.frozik.smartdialer.feature.dialpad.application.KeyTones

/** Of the system's DTMF stream volume: the dialpad's tones are feedback, quieter than a call's. */
private const val TONE_VOLUME = 80

private val TONES =
  mapOf(
    '0' to ToneGenerator.TONE_DTMF_0, '1' to ToneGenerator.TONE_DTMF_1, '2' to ToneGenerator.TONE_DTMF_2, '3' to ToneGenerator.TONE_DTMF_3,
    '4' to ToneGenerator.TONE_DTMF_4, '5' to ToneGenerator.TONE_DTMF_5, '6' to ToneGenerator.TONE_DTMF_6, '7' to ToneGenerator.TONE_DTMF_7,
    '8' to ToneGenerator.TONE_DTMF_8, '9' to ToneGenerator.TONE_DTMF_9, '*' to ToneGenerator.TONE_DTMF_S, '#' to ToneGenerator.TONE_DTMF_P,
  )

/**
 * The keys' tones on the DTMF stream, as long as a key is held, when «Dial pad tones» is on and the
 * ringer is not silenced — the user's own settings, read at each press.
 */
class SystemKeyTones(private val context: Context) : KeyTones {
  private val generator by lazy { ToneGenerator(AudioManager.STREAM_DTMF, TONE_VOLUME) }

  override fun start(key: Char) {
    val tone = TONES[key] ?: return
    val enabled = Settings.System.getInt(context.contentResolver, Settings.System.DTMF_TONE_WHEN_DIALING, 1) == 1
    val audible = context.getSystemService(AudioManager::class.java).ringerMode == AudioManager.RINGER_MODE_NORMAL
    if (enabled && audible) generator.startTone(tone)
  }

  override fun stop() = generator.stopTone()
}
