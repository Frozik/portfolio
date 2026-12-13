package io.github.frozik.smartdialer.feature.screening.infrastructure

import android.os.SystemClock
import io.github.frozik.smartdialer.feature.screening.application.ScreeningClock

object SystemScreeningClock : ScreeningClock {
  override fun elapsedMs() = SystemClock.elapsedRealtime()

  override fun wallMs() = System.currentTimeMillis()
}
