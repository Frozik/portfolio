package io.github.frozik.smartdialer.feature.call.infrastructure

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.Log
import java.io.IOException
import java.util.concurrent.Executors

internal val RINGING: AudioAttributes =
  AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()

/**
 * One looping player of the caller's ringtone per incoming call, made off the main thread as the call
 * arrives and prepared asynchronously, so ringing reads nothing from disk. Everything else runs on
 * the main thread: a player made on a thread without a looper reports there.
 */
internal class RingtonePlayers(private val context: Context) {
  /** What became of a call's player. */
  sealed interface Readiness {
    data object Pending : Readiness

    data class Ready(val player: MediaPlayer) : Readiness

    /** The ringtone cannot be read, or the call was never prepared. */
    data object Unavailable : Readiness

    /** The caller's contact rings with no sound («None» as their ringtone): only the vibration. */
    data object Silenced : Readiness
  }

  private val main = Handler(Looper.getMainLooper())
  private val loader = Executors.newSingleThreadExecutor()
  private val wanted = mutableSetOf<String>()
  private val players = mutableMapOf<String, MediaPlayer>()
  private val ready = mutableSetOf<String>()
  private val listeners = mutableMapOf<String, (Readiness) -> Unit>()
  private val unavailable = mutableSetOf<String>()
  private val silenced = mutableSetOf<String>()
  private val ringtones = ContactRingtones(context)

  fun prepare(callId: String, number: String?) {
    wanted += callId
    loader.execute {
      when (val ringtone = ringtones.of(number)) {
        ContactRingtones.Ringtone.Silent -> main.post { silence(callId) }

        is ContactRingtones.Ringtone.Sound -> {
          val player = newPlayer(ringtone.uri) ?: ringtone.uri.takeIf { it != Settings.System.DEFAULT_RINGTONE_URI }?.let { newPlayer(Settings.System.DEFAULT_RINGTONE_URI) }
          main.post { adopt(callId, player) }
        }
      }
    }
  }

  fun readiness(callId: String): Readiness {
    val player = players[callId]
    return when {
      callId in silenced -> Readiness.Silenced
      player != null && callId in ready -> Readiness.Ready(player)
      callId in wanted && callId !in unavailable -> Readiness.Pending
      else -> Readiness.Unavailable
    }
  }

  /** Hears once whether a pending player became ready or unavailable. */
  fun onSettled(callId: String, listener: (Readiness) -> Unit) {
    listeners[callId] = listener
  }

  fun forgetListener(callId: String) {
    listeners.remove(callId)
  }

  fun release(callId: String) {
    wanted -= callId
    ready -= callId
    unavailable -= callId
    silenced -= callId
    listeners.remove(callId)
    players.remove(callId)?.release()
  }

  private fun silence(callId: String) {
    if (callId !in wanted) return
    silenced += callId
    listeners.remove(callId)?.invoke(Readiness.Silenced)
  }

  private fun adopt(callId: String, player: MediaPlayer?) {
    if (player == null) {
      unavailable += callId
      listeners.remove(callId)?.invoke(Readiness.Unavailable)
      return
    }
    if (callId !in wanted) {
      player.release()
      return
    }
    players[callId] = player
    player.setOnPreparedListener {
      ready += callId
      listeners.remove(callId)?.invoke(Readiness.Ready(player))
    }
    player.prepareAsync()
  }

  private fun newPlayer(ringtone: Uri): MediaPlayer? {
    val player = MediaPlayer()
    return try {
      player.setAudioAttributes(RINGING)
      player.setDataSource(context, ringtone)
      player.isLooping = true
      player
    } catch (error: IOException) {
      unreadable(player, error)
    } catch (error: IllegalArgumentException) {
      unreadable(player, error)
    } catch (error: IllegalStateException) {
      unreadable(player, error)
    } catch (error: SecurityException) {
      unreadable(player, error)
    }
  }

  private fun unreadable(player: MediaPlayer, error: Exception): MediaPlayer? {
    Log.w(LOG_TAG, "the ringtone cannot be read; another plays instead", error)
    player.release()
    return null
  }
}
