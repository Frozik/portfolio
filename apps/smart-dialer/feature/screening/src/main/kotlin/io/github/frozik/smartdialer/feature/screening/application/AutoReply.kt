package io.github.frozik.smartdialer.feature.screening.application

/** The user's word of the calls the filter turned away: counted until the user looks. */
interface RejectionNotifier {
  fun rejected()

  fun seen()
}

/** A contact turned away during a meeting hears from the dialer at most this often. */
const val AUTO_REPLY_COOLDOWN_MS = 3 * 60 * 60 * 1_000L

interface SmsSender {
  fun canSend(): Boolean

  fun send(rawNumber: String, text: String)
}

/** When the dialer last answered a number by SMS. */
interface AutoReplyLedger {
  fun lastSentAt(number: String): Long?

  fun markSent(number: String, atMs: Long)
}

fun interface Roaming {
  fun isRoaming(): Boolean
}

/**
 * The group's SMS to a contact it turned away, as Calls Filter sends it. Only contacts: answering a
 * spammer proves the number is alive. Never when roaming, and once per cooldown, so a redial does
 * not get a second one.
 */
class AutoReply(private val sender: SmsSender, private val ledger: AutoReplyLedger, private val roaming: Roaming, private val now: () -> Long) {
  fun after(rawNumber: String?, judgement: Judgement) {
    val number = rawNumber ?: return
    val text = judgement.replyText ?: return
    if (judgement.letsThrough || !judgement.toContact) return
    val last = ledger.lastSentAt(number)
    val at = now()
    if (last != null && at - last < AUTO_REPLY_COOLDOWN_MS) return
    if (roaming.isRoaming() || !sender.canSend()) return
    sender.send(number, text)
    ledger.markSent(number, at)
  }
}
