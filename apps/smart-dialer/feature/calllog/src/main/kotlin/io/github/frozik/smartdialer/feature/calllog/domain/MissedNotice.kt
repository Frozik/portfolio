package io.github.frozik.smartdialer.feature.calllog.domain

/** The missed-call notification: about one caller, or about several calls at once; none with nothing unseen. */
sealed interface MissedNotice {
  data class One(val number: String?, val name: String?, val count: Int) : MissedNotice

  data class Several(val count: Int) : MissedNotice
}

/** Telecom's own word on missed calls: how many, and the number when there is only one. */
data class TelecomCount(val count: Int, val number: String?)

/** The notification from Telecom's count alone, before the first unlock, when the log cannot be read: no name, contacts are closed too. */
fun missedNoticeOf(told: TelecomCount): MissedNotice? = when {
  told.count <= 0 -> null
  told.count == 1 -> MissedNotice.One(told.number, name = null, count = 1)
  else -> MissedNotice.Several(told.count)
}

/** What to show for the missed calls not yet seen: one caller with their count, or the total of several callers. */
fun missedNoticeOf(unseen: List<CallLogEntry>): MissedNotice? {
  val missed = unseen.filter { it.kind == CallKind.MISSED }
  if (missed.isEmpty()) return null
  val callers = missed.map { it.number }.distinct()
  val hiddenSeveral = callers == listOf(null) && missed.size > 1
  if (callers.size > 1 || hiddenSeveral) return MissedNotice.Several(missed.size)
  val latest = missed.maxBy { it.at }
  return MissedNotice.One(latest.number, latest.name, missed.size)
}
