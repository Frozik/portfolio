package io.github.frozik.smartdialer.feature.screening.application

import io.github.frozik.callfilter.domain.CalendarRule
import io.github.frozik.callfilter.domain.Caller
import io.github.frozik.callfilter.domain.DecisionContext
import io.github.frozik.callfilter.domain.Membership
import io.github.frozik.callfilter.domain.Moment
import io.github.frozik.callfilter.domain.MomentFacts
import io.github.frozik.callfilter.domain.Ruleset
import io.github.frozik.callfilter.domain.decide
import io.github.frozik.callfilter.domain.membership
import io.github.frozik.callfilter.domain.weighsNames

private const val MS_PER_MINUTE = 60_000L

/** The ruleset in force; null while none has been imported. */
fun interface RulesetSource {
  fun current(): Ruleset?
}

/** Who calls, as the numbering plan and the address book say it. */
fun interface CallerSource {
  fun callerOf(rawNumber: String?, homeCountry: String): Caller
}

/** When this number was last turned away, from the filter's journal: the evidence of a repeat. */
fun interface RejectionMemory {
  fun lastRejectedAt(number: String, sinceMs: Long): Long?
}

/** The moment of the call, and the country of the network the phone is on. */
interface MomentSource {
  fun now(): Moment

  fun networkCountry(): String?
}

/** A calendar read at the call's minute; null when it cannot be, and the events baked into the ruleset decide. */
fun interface LiveCalendar {
  fun inEvent(rule: CalendarRule, minute: Long): Boolean?
}

/** Until when the user paused the filter — every call rings meanwhile; null when it works. */
interface FilterPause {
  fun untilMs(): Long?

  fun pauseUntil(ms: Long)

  fun resume()

  object Never : FilterPause {
    override fun untilMs(): Long? = null

    override fun pauseUntil(ms: Long) = Unit

    override fun resume() = Unit
  }
}

/** What the rules say of a call: the group that decided it, and whether it may ring. */
data class Judgement(
  val groupId: String,
  val letsThrough: Boolean,
  /** The group's SMS to a caller it turned away; null for none. */
  val replyText: String? = null,
  /** The caller is in the address book: only contacts are ever answered. */
  val toContact: Boolean = false,
)

/**
 * The groups that take a caller by the rules in force, whatever the hour: how Calls Filter files a
 * call under a group. Empty with no rules; more than one is a conflict, and the call shows in each.
 */
fun interface GroupMembership {
  fun groupsOf(rawNumber: String?): List<String>
}

/** The rules as the call path asks them, a second time, with the name the network may send. */
interface GateRules {
  fun judge(rawNumber: String?, name: String?): Judgement?

  /** Whether a rule weighs callers by name: only then is a call worth holding for the network's name. */
  fun weighsNames(): Boolean

  /** Whether the number is in the address book: a contact is never held for «one ring». */
  fun isContact(rawNumber: String?): Boolean

  /** Whether the call path may turn a caller away itself: the dialer holds the screening role, so no other filter weighed the call. */
  fun mayReject(): Boolean
}

/**
 * The filter's rules over a call, as Calls Filter applies them: the shared engine, its ruleset,
 * and the repeat evidence from the dialer's own journal. Calendars are read at the call's minute, the
 * events baked into the ruleset when they cannot be; places are unknown until the dialer tracks them.
 */
class FilterRules(
  private val rulesets: RulesetSource,
  private val callers: CallerSource,
  private val memory: RejectionMemory,
  private val moments: MomentSource,
  private val screensFirst: () -> Boolean = { false },
  private val pause: FilterPause = FilterPause.Never,
  private val calendar: LiveCalendar = LiveCalendar { _, _ -> null },
) : GateRules,
  GroupMembership {
  override fun groupsOf(rawNumber: String?): List<String> {
    val ruleset = rulesets.current() ?: return emptyList()
    return when (val found = membership(ruleset, callers.callerOf(rawNumber, ruleset.homeCountry), moments.networkCountry())) {
      is Membership.One -> listOf(found.group.id)
      is Membership.Conflict -> found.groups.map { it.id }
    }
  }

  override fun weighsNames(): Boolean = rulesets.current()?.weighsNames() == true

  override fun mayReject(): Boolean = screensFirst()

  override fun isContact(rawNumber: String?): Boolean = rawNumber != null && callers.callerOf(rawNumber, rulesets.current()?.homeCountry ?: "").contact != null

  /** Null when there are no rules to judge by: the call rings. */
  override fun judge(rawNumber: String?, name: String?): Judgement? {
    val ruleset = rulesets.current() ?: return null
    val moment = moments.now()
    val caller = callers.callerOf(rawNumber, ruleset.homeCountry).copy(name = name)
    val country = moments.networkCountry()
    val facts =
      object : MomentFacts {
        override val networkCountry: String? = country

        override fun inEvent(rule: CalendarRule, minute: Long): Boolean = calendar.inEvent(rule, minute) ?: rule.bakedEvents.any { it.contains(minute) }

        override fun atPlace(placeId: String): Boolean? = null
      }
    val longestWindow = ruleset.groups.maxOfOrNull { it.repeatWindowMinutes } ?: 0
    val lastRejected = rawNumber?.let { memory.lastRejectedAt(it, moment.epochMs - longestWindow * MS_PER_MINUTE) }
    val paused = (pause.untilMs() ?: 0) > moment.epochMs
    val decision = decide(ruleset, caller, moment, DecisionContext(paused = paused, lastRejectedAtEpochMs = lastRejected, facts = facts))
    return Judgement(decision.group.id, decision.letsThrough, decision.group.autoReplyText.takeIf { it.isNotBlank() }, caller.contact != null)
  }
}

/** What the dialer's screening service needs of the process. */
interface ScreeningOwner {
  val filterRules: FilterRules

  val screeningLedger: ScreeningLedger

  /** The group's SMS to a contact it turned away. */
  val autoReply: AutoReply

  /** The summary of the calls turned away. */
  val rejections: RejectionNotifier

  /** Reads the ruleset Calls Filter publishes again, off the caller's thread. */
  fun refreshRules()
}
