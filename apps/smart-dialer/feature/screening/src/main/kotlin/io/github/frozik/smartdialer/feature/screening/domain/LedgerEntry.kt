package io.github.frozik.smartdialer.feature.screening.domain

enum class LedgerVerdict {
  PASS,
  SILENT,
  REJECT,
}

/** Who checked the call before it reached the dialer: in this stage never the dialer itself. */
enum class FirstStage {
  NOT_OURS,
  OURS,
}

/** How a call ended, as the journal keeps it. */
enum class LedgerEnd {
  LOCAL,
  REMOTE,
  ERROR,
  MISSED,
  REJECTED,
  CANCELED,
  BUSY,
  ANSWERED_ELSEWHERE,
  OTHER,
}

/** What the call path reports once a call is over. */
data class ScreeningOutcome(val ringMs: Long?, val hfpRang: Boolean, val answeredWhileWaiting: Boolean, val end: LedgerEnd, val handedOff: Boolean)

/** Why a call rang past the filter, which never weighed it. */
enum class LedgerBypass {
  EMERGENCY_NUMBER,
  CALLBACK_MODE,
  NETWORK_EMERGENCY,
}

/** One call in the filter's journal. */
data class LedgerEntry(
  val creationTimeMs: Long,
  val number: String?,
  val verdict: LedgerVerdict,
  val bypass: LedgerBypass?,
  val firstStage: FirstStage,
  val beforeUnlock: Boolean,
  val nameWaitMs: Long?,
  val outcome: ScreeningOutcome,
  /** The filter's group that decided the call; null when no rule weighed it. */
  val groupId: String? = null,
)
