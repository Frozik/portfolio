package io.github.frozik.smartdialer.app.skin

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import io.github.frozik.smartdialer.core.design.skin.Skin
import io.github.frozik.smartdialer.feature.call.presentation.CallBannerSkin
import io.github.frozik.smartdialer.feature.call.presentation.CallScreenSkin
import io.github.frozik.smartdialer.feature.calllog.presentation.CallLogSkin
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactsSkin
import io.github.frozik.smartdialer.feature.dialpad.presentation.DialpadSkin
import io.github.frozik.smartdialer.feature.onboarding.presentation.OnboardingSkin
import io.github.frozik.smartdialer.feature.screening.presentation.EmergencyCardSkin
import io.github.frozik.smartdialer.feature.search.presentation.SearchSkin
import io.github.frozik.smartdialer.skins.coloros.ColorOsSkin
import io.github.frozik.smartdialer.skins.pixel.PixelSkin
import io.github.frozik.smartdialer.skins.pixel.call.PixelCallBanner
import io.github.frozik.smartdialer.skins.pixel.call.PixelCallScreen
import io.github.frozik.smartdialer.skins.pixel.calllog.PixelCallLog
import io.github.frozik.smartdialer.skins.pixel.contacts.PixelContacts
import io.github.frozik.smartdialer.skins.pixel.dialpad.PixelDialpad
import io.github.frozik.smartdialer.skins.pixel.onboarding.PixelOnboarding
import io.github.frozik.smartdialer.skins.pixel.screening.PixelEmergencyCard
import io.github.frozik.smartdialer.skins.pixel.search.PixelSearch

/** The skins this version has, and the default that draws whatever another skin does not cover. */
object Skins {
  val all: List<Skin> = listOf(PixelSkin, ColorOsSkin)
  val default: Skin = PixelSkin

  /** Only the default skin draws the screens yet, so it draws them under every skin. */
  val callScreen: CallScreenSkin = PixelCallScreen

  val callBanner: CallBannerSkin = PixelCallBanner

  val dialpad: DialpadSkin = PixelDialpad

  val callLog: CallLogSkin = PixelCallLog

  val onboarding: OnboardingSkin = PixelOnboarding

  val search: SearchSkin = PixelSearch

  val contacts: ContactsSkin = PixelContacts

  val emergencyCard: EmergencyCardSkin = PixelEmergencyCard

  /** Shows the launcher icon of [skin] alone; the app keeps running while the launcher catches up. */
  fun showIconOf(context: Context, skin: Skin) {
    val packages = context.packageManager
    all.forEach { other ->
      val wanted = if (other.id == skin.id) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED
      val component = ComponentName(context, other.launcherAlias)
      if (packages.getComponentEnabledSetting(component) != wanted) {
        packages.setComponentEnabledSetting(component, wanted, PackageManager.DONT_KILL_APP)
      }
    }
  }
}
