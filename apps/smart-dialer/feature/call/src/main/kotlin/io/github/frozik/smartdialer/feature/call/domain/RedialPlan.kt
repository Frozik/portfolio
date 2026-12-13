package io.github.frozik.smartdialer.feature.call.domain

private const val FIRST_PAUSE_MS = 5_000L
private const val SHORT_PAUSE_MS = 60_000L
private const val LONG_PAUSE_MS = 180_000L
private const val SHORT_PAUSES_UNTIL = 4
private const val ATTEMPTS = 10

/** Why an outgoing call ended before anyone answered, as far as a retry cares. */
enum class Unanswered {
  BUSY,
  NETWORK,
  OTHER,
}

/**
 * ColorOS's auto-redial: after a busy line or a network failure the number is tried again, the first
 * time after 5 s, then after a minute up to the 4th try, then every 3 minutes, 10 tries in all; any
 * other ending is no reason to try again. Null when no try is left.
 */
fun nextTryInMs(reason: Unanswered, triesMade: Int): Long? = when {
  reason == Unanswered.OTHER || triesMade >= ATTEMPTS -> null
  triesMade == 0 -> FIRST_PAUSE_MS
  triesMade < SHORT_PAUSES_UNTIL -> SHORT_PAUSE_MS
  else -> LONG_PAUSE_MS
}
