package io.github.frozik.smartdialer.app.shell

import androidx.annotation.DrawableRes
import androidx.annotation.StringRes
import androidx.navigation3.runtime.NavKey
import io.github.frozik.smartdialer.app.R
import kotlinx.serialization.Serializable

/** A tab of the dialer's bottom bar: its key in the back stack, its icon and its label. */
@Serializable
sealed interface Tab : NavKey {
  @get:DrawableRes
  val icon: Int

  @get:StringRes
  val label: Int

  val tag: String

  @Serializable
  data object Home : Tab {
    override val icon get() = R.drawable.tab_home
    override val label get() = R.string.tab_home
    override val tag get() = "tab.home"
  }

  @Serializable
  data object Contacts : Tab {
    override val icon get() = R.drawable.tab_contacts
    override val label get() = R.string.tab_contacts
    override val tag get() = "tab.contacts"
  }

  @Serializable
  data object Keypad : Tab {
    override val icon get() = R.drawable.tab_keypad
    override val label get() = R.string.tab_keypad
    override val tag get() = "tab.keypad"
  }
}

val TABS = listOf(Tab.Home, Tab.Contacts, Tab.Keypad)

/** One number's history, over the tab it was opened from. */
@Serializable
data class History(val number: String) : NavKey

/** A contact's card, over the screen it was opened from. */
@Serializable
data class ContactCard(val lookupUri: String) : NavKey

/** The call filter's groups and decisions, over the tab the menu was opened from. */
@Serializable
data object FilterKey : NavKey

/** One group of the filter, over the filter. */
@Serializable
data class FilterGroupKey(val groupId: String) : NavKey

/** The settings, over the tab the menu was opened from. */
@Serializable
data object SettingsKey : NavKey

/** The numbers on the keys 2 to 9, over the settings. */
@Serializable
data object SpeedDialKey : NavKey

/** The app's version and the way back to the phone's dialer. */
@Serializable
data object AboutKey : NavKey

/** The contacts' search, over Home. */
@Serializable
data object Search : NavKey
