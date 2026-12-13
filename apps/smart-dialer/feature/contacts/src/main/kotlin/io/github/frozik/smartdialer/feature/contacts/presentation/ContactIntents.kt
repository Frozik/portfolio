package io.github.frozik.smartdialer.feature.contacts.presentation

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.ContactsContract
import android.util.Log

private const val LOG_TAG = "SmartDialerContacts"

/** What the contacts' screens hand to other apps: the editor, messages, mail, maps, the browser. */
internal class ContactIntents(private val context: Context) {
  fun edit(lookupUri: String) = start(Intent(Intent.ACTION_EDIT, Uri.parse(lookupUri)).putExtra("finishActivityOnSaveCompleted", true))

  fun create() = start(Intent(Intent.ACTION_INSERT, ContactsContract.Contacts.CONTENT_URI).putExtra("finishActivityOnSaveCompleted", true))

  fun message(number: String) = start(Intent(Intent.ACTION_SENDTO, Uri.fromParts("smsto", number, null)))

  fun email(address: String) = start(Intent(Intent.ACTION_SENDTO, Uri.fromParts("mailto", address, null)))

  fun map(address: String) = start(Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=${Uri.encode(address)}")))

  fun web(url: String) = start(Intent(Intent.ACTION_VIEW, Uri.parse(if (url.contains("://")) url else "https://$url")))

  /** Another app's action on the contact: its data row, opened by the app that owns its type. */
  fun app(dataId: Long, mimeType: String) =
    start(Intent(Intent.ACTION_VIEW).setDataAndType(android.content.ContentUris.withAppendedId(ContactsContract.Data.CONTENT_URI, dataId), mimeType))

  fun appSettings() = start(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null)))

  fun copy(text: String) {
    context.getSystemService(ClipboardManager::class.java)?.setPrimaryClip(ClipData.newPlainText(text, text))
  }

  private fun start(intent: Intent) {
    try {
      context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    } catch (none: ActivityNotFoundException) {
      Log.w(LOG_TAG, "no app takes ${intent.action}", none)
    }
  }
}
