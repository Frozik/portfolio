package io.github.frozik.smartdialer.feature.dialpad.presentation

import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Context
import android.view.textclassifier.TextClassifier

/** A clip older than this is no number the user just copied to call. */
private const val FRESH_MS = 10 * 60 * 1000L

/** Below this the system's classifier says the clip is no phone number. */
private const val PHONE_CONFIDENCE = 0.5f

/**
 * Whether the clipboard holds what looks like a number to call, judged from its description alone:
 * the text itself is read only when the user taps «Paste number», so Android shows no paste toast
 * for merely opening the keypad.
 */
internal class ClipboardOffer(private val context: Context) {
  private val clipboard get() = context.getSystemService(ClipboardManager::class.java)

  fun offered(dismissedAt: Long?): Boolean {
    val description = clipboard?.primaryClipDescription ?: return false
    if (!description.hasMimeType(ClipDescription.MIMETYPE_TEXT_PLAIN)) return false
    if (description.extras?.getBoolean(ClipDescription.EXTRA_IS_SENSITIVE) == true) return false
    if (System.currentTimeMillis() - description.timestamp > FRESH_MS || description.timestamp == dismissedAt) return false
    val classified = description.classificationStatus == ClipDescription.CLASSIFICATION_COMPLETE
    return !classified || description.getConfidenceScore(TextClassifier.TYPE_PHONE) >= PHONE_CONFIDENCE
  }

  /** The moment the clip was copied: a dismissed offer stays away until something new is copied. */
  fun stamp(): Long? = clipboard?.primaryClipDescription?.timestamp

  /** The clip's text, read now that the user asked for it. */
  fun text(): String? = clipboard?.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(context)?.toString()

  fun watch(onChange: () -> Unit): () -> Unit {
    val listener = ClipboardManager.OnPrimaryClipChangedListener(onChange)
    clipboard?.addPrimaryClipChangedListener(listener)
    return { clipboard?.removePrimaryClipChangedListener(listener) }
  }
}
