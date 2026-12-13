package io.github.frozik.smartdialer.feature.screening.application

/** What a group does, as the filter's screen says it. */
enum class GroupDoes {
  RINGS,
  REJECTS,
}

/** A decision as the overview lists it, newest first. */
data class DecisionLine(val atMs: Long, val number: String?, val verdict: String, val groupId: String?)

/** The journal's newest rows, for the overview. */
fun interface RecentDecisions {
  fun latest(limit: Int): List<DecisionLine>
}
