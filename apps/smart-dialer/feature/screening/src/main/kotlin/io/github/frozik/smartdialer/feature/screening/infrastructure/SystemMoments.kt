package io.github.frozik.smartdialer.feature.screening.infrastructure

import android.content.Context
import android.telephony.TelephonyManager
import io.github.frozik.callfilter.domain.Moment
import io.github.frozik.smartdialer.feature.screening.application.MomentSource
import java.time.LocalDateTime
import java.time.ZoneOffset
import java.util.Locale

private const val SECONDS_PER_MINUTE = 60L

/** The wall clock where the phone is, and its network's country. */
class SystemMoments(private val context: Context) : MomentSource {
  override fun now(): Moment = Moment(System.currentTimeMillis(), LocalDateTime.now().toEpochSecond(ZoneOffset.UTC) / SECONDS_PER_MINUTE)

  override fun networkCountry(): String? = context.getSystemService(TelephonyManager::class.java)?.networkCountryIso?.takeIf { it.isNotBlank() }?.uppercase(Locale.ROOT)
}
