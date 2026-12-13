package io.github.frozik.smartdialer.app.shell

import io.github.frozik.smartdialer.feature.call.application.ElsewhereCalls
import io.github.frozik.smartdialer.feature.call.presentation.CallBannerSkin
import io.github.frozik.smartdialer.feature.calllog.presentation.CallLogScreens
import io.github.frozik.smartdialer.feature.contacts.application.ContactsModel
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactsSkin
import io.github.frozik.smartdialer.feature.dialpad.application.DialpadModel
import io.github.frozik.smartdialer.feature.dialpad.presentation.DialpadSkin
import io.github.frozik.smartdialer.feature.screening.application.EmergencyCardModel
import io.github.frozik.smartdialer.feature.screening.presentation.EmergencyCardSkin
import io.github.frozik.smartdialer.feature.search.application.SearchModel
import io.github.frozik.smartdialer.feature.search.presentation.SearchSkin

/** What the top of the tabs may carry: the way back to a call in the phone's own dialer, and the warning after an emergency call. */
class ShellNotices(val elsewhere: ElsewhereCalls, val bannerSkin: CallBannerSkin, val emergencyCard: EmergencyCardModel, val emergencyCardSkin: EmergencyCardSkin)

/** What the ☰ menu's screens draw from: the settings and the call filter. */
class ShellMenu(val settings: SettingsHooks, val filter: FilterScreens)

/** What the shell's screens draw from: the features' models and the skin's drawings of them. */
class ShellScreens(
  val dialpad: DialpadModel,
  val dialpadSkin: DialpadSkin,
  val callLog: CallLogScreens,
  val search: SearchModel,
  val searchSkin: SearchSkin,
  val notices: ShellNotices,
  val contacts: ContactsModel,
  val contactsSkin: ContactsSkin,
  val menu: ShellMenu,
)
