package io.github.frozik.smartdialer.feature.call.infrastructure

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import io.github.frozik.smartdialer.feature.call.domain.FlipWatch

/**
 * «Face down to silence», as OnePlus phones do it: while a call rings, turning the phone over from
 * screen up to screen down silences the ringer. A phone already lying face down when the call came
 * stays as it is: only the flip counts.
 */
class FaceDownSilencer(context: Context, private val onFlip: () -> Unit) : SensorEventListener {
  private val sensors = context.getSystemService(SensorManager::class.java)
  private var flips = FlipWatch()
  private var watching = false

  fun watch(on: Boolean) {
    if (on == watching) return
    watching = on
    flips = FlipWatch()
    val gravity = sensors?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) ?: return
    if (on) sensors.registerListener(this, gravity, SensorManager.SENSOR_DELAY_NORMAL) else sensors.unregisterListener(this)
  }

  override fun onSensorChanged(event: SensorEvent) {
    if (flips.flipped(event.values[2])) onFlip()
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
}
