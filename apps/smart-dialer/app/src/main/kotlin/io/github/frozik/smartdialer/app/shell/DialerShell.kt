package io.github.frozik.smartdialer.app.shell

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.Icon
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.navigation3.runtime.NavBackStack
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberNavBackStack
import androidx.navigation3.runtime.rememberSaveableStateHolderNavEntryDecorator
import androidx.navigation3.ui.NavDisplay
import io.github.frozik.smartdialer.feature.call.presentation.ElsewhereBanner
import io.github.frozik.smartdialer.feature.calllog.presentation.CallLogTab
import io.github.frozik.smartdialer.feature.calllog.presentation.HistoryScreen
import io.github.frozik.smartdialer.feature.calllog.presentation.LogRoutes
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactCardScreen
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactsRoutes
import io.github.frozik.smartdialer.feature.contacts.presentation.ContactsTab
import io.github.frozik.smartdialer.feature.contacts.presentation.FavouritesStrip
import io.github.frozik.smartdialer.feature.dialpad.presentation.DialpadTab
import io.github.frozik.smartdialer.feature.screening.presentation.EmergencyCardSlot
import io.github.frozik.smartdialer.feature.search.presentation.SearchScreen
import kotlinx.coroutines.launch

/**
 * The dialer outside a call: the tabs and their screens. Home is the root; another tab sits on top
 * of it, so «Back» from it comes home, and «Back» from Home leaves.
 */
@Composable
fun DialerShell(screens: ShellScreens, request: ShellRequest, onHandled: ((ShellRequest) -> ShellRequest) -> Unit) {
  val backStack = rememberNavBackStack(Tab.Home)
  LaunchedEffect(request.tab) {
    request.tab?.let { backStack.show(it) }
    onHandled { it.copy(tab = null) }
  }
  LaunchedEffect(request.contact) {
    request.contact?.let { backStack.add(ContactCard(it)) }
    onHandled { it.copy(contact = null) }
  }
  LaunchedEffect(request.filter) {
    if (request.filter && backStack.lastOrNull() != FilterKey) backStack.add(FilterKey)
    onHandled { it.copy(filter = false) }
  }
  val drawer = rememberDrawerState(DrawerValue.Closed)
  val scope = rememberCoroutineScope()
  var clearing by rememberSaveable { mutableStateOf(false) }
  val closeThen = { action: () -> Unit ->
    scope.launch { drawer.close() }
    action()
  }
  ModalNavigationDrawer(
    drawerState = drawer,
    gesturesEnabled = drawer.isOpen,
    drawerContent = {
      ShellDrawer(
        DrawerRoutes(filter = { closeThen { backStack.add(FilterKey) } }, settings = {
          closeThen { backStack.add(SettingsKey) }
        }, clearLog = { closeThen { clearing = true } }, about = { closeThen { backStack.add(AboutKey) } }),
      )
    },
  ) {
    ShellContent(screens, backStack, onMenu = { scope.launch { drawer.open() } })
  }
  request.toGroup?.let { number -> GroupSheet(screens.menu.filter, number, onDone = { onHandled { it.copy(toGroup = null) } }) }
  if (clearing) {
    ClearLogDialog(onClear = {
      clearing = false
      screens.callLog.model.clear()
    }, onDismiss = { clearing = false })
  }
}

@Composable
private fun ShellContent(screens: ShellScreens, backStack: NavBackStack<NavKey>, onMenu: () -> Unit) {
  val routes = contactsRoutes(backStack, screens)
  var grouping by rememberSaveable { mutableStateOf<String?>(null) }
  grouping?.let { number -> GroupSheet(screens.menu.filter, number, onDone = { grouping = null }) }
  Scaffold(
    bottomBar = { if (backStack.lastOrNull() is Tab) TabBar(backStack) },
  ) { padding ->
    NavDisplay(
      backStack = backStack,
      modifier = Modifier.padding(padding),
      onBack = { backStack.removeLastOrNull() },
      entryDecorators = listOf(rememberSaveableStateHolderNavEntryDecorator()),
      entryProvider =
      entryProvider {
        entry<Tab.Home> {
          Column(Modifier.fillMaxSize().statusBarsPadding()) {
            screens.searchSkin.Bar(onOpen = { backStack.add(Search) }, onMenu = onMenu, Modifier)
            ElsewhereBanner(screens.notices.elsewhere, screens.notices.bannerSkin)
            EmergencyCardSlot(screens.notices.emergencyCard, screens.notices.emergencyCardSkin)
            CallLogTab(screens.callLog, logRoutes(backStack, routes) { grouping = it }) {
              FavouritesStrip(screens.contacts, screens.contactsSkin, routes)
            }
          }
        }
        entry<Tab.Contacts> {
          Column(Modifier.fillMaxSize().statusBarsPadding()) {
            screens.searchSkin.Bar(onOpen = { backStack.add(Search) }, onMenu = onMenu, Modifier)
            ContactsTab(screens.contacts, screens.contactsSkin, routes, Modifier.weight(1f))
          }
        }
        entry<Tab.Keypad> {
          Column(Modifier.fillMaxSize().statusBarsPadding()) {
            ElsewhereBanner(screens.notices.elsewhere, screens.notices.bannerSkin)
            DialpadTab(screens.dialpad, screens.dialpadSkin, Modifier.weight(1f))
          }
        }
        entry<Search> { SearchScreen(screens.search, screens.searchSkin, onBack = { backStack.removeLastOrNull() }, onContact = routes.openCard) }
        entry<History> { key -> HistoryScreen(screens.callLog, key.number, logRoutes(backStack, routes) { grouping = it }, onBack = { backStack.removeLastOrNull() }) }
        entry<FilterKey> { FilterScreen(screens.menu.filter, onGroup = { backStack.add(FilterGroupKey(it)) }, onBack = { backStack.removeLastOrNull() }) }
        entry<FilterGroupKey> { key -> FilterGroupScreen(screens.menu.filter, key.groupId, onBack = { backStack.removeLastOrNull() }) }
        entry<SettingsKey> {
          SettingsScreen(screens.menu.settings, onBack = { backStack.removeLastOrNull() }, onAbout = { backStack.add(AboutKey) }, onSpeedDial = { backStack.add(SpeedDialKey) })
        }
        entry<SpeedDialKey> { SpeedDialScreen(screens.menu.settings, onBack = { backStack.removeLastOrNull() }) }
        entry<AboutKey> { AboutScreen(screens.menu.settings, onBack = { backStack.removeLastOrNull() }) }
        entry<ContactCard> { key -> ContactCardScreen(screens.contacts, screens.contactsSkin, key.lookupUri, routes) }
      },
    )
  }
}

/** The tabs at the bottom, under the tabs only: a screen over a tab has the whole height. */
@Composable
private fun TabBar(backStack: NavBackStack<NavKey>) {
  NavigationBar {
    TABS.forEach { tab ->
      NavigationBarItem(
        selected = backStack.lastOrNull() == tab,
        onClick = { backStack.show(tab) },
        icon = { Icon(painterResource(tab.icon), contentDescription = null) },
        label = { Text(stringResource(tab.label)) },
        modifier = Modifier.testTag(tab.tag),
      )
    }
  }
}

/** What an intent asked of the shell: a tab, the groups for a number, the filter, a contact's card. */
data class ShellRequest(val tab: Tab? = null, val toGroup: String? = null, val filter: Boolean = false, val contact: String? = null)

/** Where the contacts' screens lead: the card over the screen it opened from, the search, the tabs. */
private fun contactsRoutes(backStack: NavBackStack<NavKey>, screens: ShellScreens) = ContactsRoutes(
  openCard = { backStack.add(ContactCard(it)) },
  search = { backStack.add(Search) },
  allContacts = { backStack.show(Tab.Contacts) },
  dial = { number ->
    screens.dialpad.fill(number)
    backStack.show(Tab.Keypad)
  },
  back = { backStack.removeLastOrNull() },
)

private fun logRoutes(backStack: NavBackStack<NavKey>, routes: ContactsRoutes, toGroup: (String) -> Unit) = LogRoutes(history = {
  backStack.add(History(it))
}, contact = routes.openCard, dial = routes.dial, toGroup = toGroup)

private fun NavBackStack<NavKey>.show(tab: Tab) {
  if (lastOrNull() == tab) return
  retainAll { it == Tab.Home }
  if (isEmpty()) add(Tab.Home)
  if (tab != Tab.Home) add(tab)
}
