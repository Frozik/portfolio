package io.github.frozik.callsfilter.screening.domain

/**
 * A side of a group, read the way a call is screened: its numbers and pools by the caller's
 * prefixes — one hash lookup per digit of the caller, however many thousands there are — and the
 * other members one by one.
 */
data class MemberSet(val members: List<Member>) {
  private val numbers: Set<String> = members.filterIsInstance<Member.Prefix>().filter { it.exact }.mapTo(HashSet()) { it.digits }
  private val pools: Set<String> = members.filterIsInstance<Member.Prefix>().filterNot { it.exact }.mapTo(HashSet()) { it.digits }

  /** The members no prefix can stand for: patterns with a wildcard inside, specials, contacts. */
  val others: List<Member> = members.filterNot { it is Member.Prefix }

  /** Whether a number or a pool of this side covers the number. */
  fun coversByPrefix(number: String?): Boolean = number != null && (number in numbers || (0..number.length).any { number.substring(0, it) in pools })
}
