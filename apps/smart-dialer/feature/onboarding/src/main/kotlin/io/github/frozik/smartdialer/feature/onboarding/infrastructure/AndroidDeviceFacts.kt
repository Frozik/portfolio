package io.github.frozik.smartdialer.feature.onboarding.infrastructure

import android.app.NotificationManager
import android.app.role.RoleManager
import android.content.Context
import android.os.PowerManager
import io.github.frozik.smartdialer.feature.onboarding.application.DeviceFactsSource
import io.github.frozik.smartdialer.feature.onboarding.domain.DeviceFacts

class AndroidDeviceFacts(private val context: Context) : DeviceFactsSource {
  override fun read() = DeviceFacts(
    roleHeld = context.getSystemService(RoleManager::class.java).isRoleHeld(RoleManager.ROLE_DIALER),
    batteryExempt = context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName),
    fullScreenAllowed = context.getSystemService(NotificationManager::class.java).canUseFullScreenIntent(),
  )
}
