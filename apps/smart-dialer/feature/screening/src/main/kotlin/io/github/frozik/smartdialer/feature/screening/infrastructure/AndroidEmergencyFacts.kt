package io.github.frozik.smartdialer.feature.screening.infrastructure

import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.provider.Settings
import android.telecom.CallScreeningService
import android.telephony.CarrierConfigManager
import android.telephony.SubscriptionManager
import android.util.Log
import io.github.frozik.smartdialer.core.phone.EmergencyMarks
import io.github.frozik.smartdialer.feature.screening.application.EmergencyFacts
import io.github.frozik.smartdialer.feature.screening.domain.OtherScreener
import io.github.frozik.smartdialer.feature.screening.domain.PhoneMoment
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.withContext

private const val LOG_TAG = "SmartDialerScreening"

/** The phone's side of the warning card: the marks the dialer keeps, the operator's window, the installed screening apps. */
class AndroidEmergencyFacts(private val context: Context, private val emergencyMarks: EmergencyMarks) : EmergencyFacts {
  override fun marks(): Flow<PhoneMoment?> = emergencyMarks.last.map { mark -> mark?.let { PhoneMoment(it.atWallMs, it.atElapsedMs, it.bootCount) } }

  override fun now() = PhoneMoment(System.currentTimeMillis(), SystemClock.elapsedRealtime(), Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, 0))

  /** Only the phone-state permission reads the operator's settings; without it Android's default stands. */
  override suspend fun carrierSeconds(): Int? = withContext(Dispatchers.IO) {
    val key = CarrierConfigManager.KEY_DURATION_BLOCKING_DISABLED_AFTER_EMERGENCY_INT
    try {
      context.getSystemService(CarrierConfigManager::class.java)?.getConfigForSubId(SubscriptionManager.getDefaultSubscriptionId(), key)?.takeIf {
        it.containsKey(key)
      }?.getInt(key)
    } catch (refused: SecurityException) {
      Log.i(LOG_TAG, "the operator's settings are closed: the default window stands", refused)
      null
    }
  }

  override suspend fun otherScreeners(): List<OtherScreener> = withContext(Dispatchers.IO) {
    val packages = context.packageManager
    packages
      .queryIntentServices(Intent(CallScreeningService.SERVICE_INTERFACE), 0)
      .map { it.serviceInfo }
      .filter { it.packageName != context.packageName }
      .distinctBy { it.packageName }
      .map { service ->
        OtherScreener(service.applicationInfo.loadLabel(packages).toString(), service.packageName, launchable = packages.getLaunchIntentForPackage(service.packageName) != null)
      }
  }
}
