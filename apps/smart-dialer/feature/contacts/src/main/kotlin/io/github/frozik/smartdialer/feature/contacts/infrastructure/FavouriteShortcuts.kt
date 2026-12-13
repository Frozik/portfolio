package io.github.frozik.smartdialer.feature.contacts.infrastructure

import android.content.Context
import android.content.Intent
import android.content.pm.ShortcutInfo
import android.content.pm.ShortcutManager
import android.graphics.ImageDecoder
import android.graphics.drawable.Icon
import android.net.Uri
import android.util.Log
import io.github.frozik.smartdialer.feature.contacts.application.ShortcutPublisher
import io.github.frozik.smartdialer.feature.contacts.domain.ContactEntry
import java.io.IOException

/** What the dialer's main screen is asked to do by a favourite's shortcut: open the card at [OPEN_CONTACT_URI]. */
const val OPEN_CONTACT = "io.github.frozik.smartdialer.action.OPEN_CONTACT"
const val OPEN_CONTACT_URI = "lookup_uri"

private const val LOG_TAG = "SmartDialerContacts"

/** The launcher shows four shortcuts at most under an app's icon. */
private const val SHORTCUTS = 4

/** The favourites as the launcher's shortcuts under the dialer's icon, in the strip's order. */
class FavouriteShortcuts(private val context: Context) : ShortcutPublisher {
  override fun publish(favourites: List<ContactEntry>) {
    val manager = context.getSystemService(ShortcutManager::class.java) ?: return
    val shortcuts =
      favourites.take(SHORTCUTS).mapIndexed { rank, favourite ->
        ShortcutInfo.Builder(context, "favourite-${favourite.id}")
          .setShortLabel(favourite.name)
          .setIcon(iconOf(favourite))
          .setRank(rank)
          .setIntent(Intent(OPEN_CONTACT).setPackage(context.packageName).putExtra(OPEN_CONTACT_URI, favourite.lookupUri))
          .build()
      }
    try {
      manager.dynamicShortcuts = shortcuts
    } catch (limited: IllegalStateException) {
      Log.w(LOG_TAG, "the launcher took no shortcuts now", limited)
    }
  }

  private fun iconOf(favourite: ContactEntry): Icon {
    val photo =
      favourite.photo?.let { uri ->
        try {
          ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.contentResolver, Uri.parse(uri)))
        } catch (unreadable: IOException) {
          null.also { Log.i(LOG_TAG, "no photo for a shortcut", unreadable) }
        }
      }
    return photo?.let(Icon::createWithAdaptiveBitmap) ?: Icon.createWithResource(context, android.R.drawable.ic_menu_call)
  }
}
