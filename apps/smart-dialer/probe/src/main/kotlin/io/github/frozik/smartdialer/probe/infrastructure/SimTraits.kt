package io.github.frozik.smartdialer.probe.infrastructure

import android.content.Context
import android.telecom.PhoneAccountHandle
import android.telephony.SubscriptionManager
import android.telephony.TelephonyManager

/** The SIM a call came on, without its number: slot, network and roaming. */
internal fun simTraits(context: Context, account: PhoneAccountHandle?): Map<String, Any> {
  if (account == null) return mapOf("sim" to "none")
  val telephony = context.getSystemService(TelephonyManager::class.java)
  val subscription = telephony.getSubscriptionId(account)
  if (subscription == SubscriptionManager.INVALID_SUBSCRIPTION_ID) return mapOf("sim" to "not-a-sim")
  val line = telephony.createForSubscriptionId(subscription)
  val slot =
    try {
      context.getSystemService(SubscriptionManager::class.java).getActiveSubscriptionInfo(subscription)?.simSlotIndex?.let { "slot$it" } ?: "inactive"
    } catch (denied: SecurityException) {
      "unknown:${denied::class.simpleName}"
    }
  return mapOf("sim" to slot, "mccmnc" to line.networkOperator, "roaming" to line.isNetworkRoaming)
}
