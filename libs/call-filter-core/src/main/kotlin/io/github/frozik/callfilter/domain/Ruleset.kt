package io.github.frozik.callfilter.domain

enum class Action { BLOCK, PASS }

/** «A repeat rings»: when a rule blocks, a second call within the group's window rings anyway. */
sealed interface RepeatPass {
  fun isOn(nowEpochMs: Long): Boolean

  data object Off : RepeatPass {
    override fun isOn(nowEpochMs: Long): Boolean = false
  }

  data object Always : RepeatPass {
    override fun isOn(nowEpochMs: Long): Boolean = true
  }

  data class Until(val epochMs: Long) : RepeatPass {
    override fun isOn(nowEpochMs: Long): Boolean = nowEpochMs < epochMs
  }
}

enum class GroupKind { CUSTOM, MY_CONTACTS, STRANGERS }

enum class SpecialMask { HIDDEN, FOREIGN, PREMIUM_RATE, VOIP, TOLL_FREE }

sealed interface Member {
  data class Number(val regex: Regex) : Member

  /** One number, or every number starting with `digits`: a pool. */
  data class Prefix(val digits: String, val exact: Boolean) : Member {
    fun covers(number: String): Boolean = if (exact) number == digits else number.startsWith(digits)
  }

  data class Special(val mask: SpecialMask) : Member

  data class Contact(val numbers: List<String>, val lookupKey: String) : Member

  /** A name mask, anchored over the normalized name: only a dialer can weigh it, once the name is there. */
  data class Name(val regex: Regex, val field: NameField) : Member
}

/** Which name a name mask reads: the network's, the address book's, or either. */
enum class NameField { CALLER, CONTACT, ANY }

/** Whether any group weighs callers by name: then the dialer waits a moment for the network's name. */
fun Ruleset.weighsNames(): Boolean = groups.any { group -> (group.include.others + group.exclude.others).any { it is Member.Name } }

/** Half-open `[from, to)` in floating minutes: local wall-clock minutes since 1970, no time zone. */
data class Window(val from: Long, val to: Long) {
  fun contains(minute: Long): Boolean = minute >= from && minute < to
}

enum class CalendarMode { EXCEPT_EVENTS, ONLY_DURING_EVENTS }

sealed interface CalendarSource {
  data class Device(val accountType: String, val accountName: String, val calendarName: String) : CalendarSource

  data class Ics(val id: String) : CalendarSource
}

data class EventFilter(val skipDeclined: Boolean, val includeAllDay: Boolean, val minutesBefore: Int, val minutesAfter: Int)

data class CalendarRule(val mode: CalendarMode, val filter: EventFilter, val source: CalendarSource, val bakedEvents: List<Window>)

/** When a group is in force: a schedule, calendars and places, all of which must hold. */
data class Conditions(
  val hasSchedule: Boolean,
  val windows: List<Window>,
  val calendars: List<CalendarRule>,
  /** The IANA zone whose clock the windows are on; `null` for the phone's own. */
  val zone: String? = null,
  val places: List<PlaceRule> = emptyList(),
)

enum class PlaceMode { ONLY_AT, EXCEPT_AT }

/** Where the phone must (or must not) be for a group to be in force; its state comes from the geofences. */
data class PlaceRule(val id: String, val mode: PlaceMode)

data class Group(
  val id: String,
  val kind: GroupKind,
  val include: MemberSet,
  val exclude: MemberSet,
  val excludeMyContacts: Boolean,
  /** What the group does with a call it takes, while it is in force. */
  val action: Action,
  /** When the group is in force; `null`: always. */
  val conditions: Conditions?,
  val repeatWindowMinutes: Int,
  /** Switched off by the user: passed over in finding a caller's group, whatever its conditions. */
  val off: Boolean,
  val createdAtEpochMs: Long,
  val autoReplyText: String,
  val repeatPass: RepeatPass = RepeatPass.Off,
  /** A custom group's name, for the shade; empty for the special two. */
  val name: String = "",
)

data class GroupChoice(val id: String, val name: String)

/** The book as the app compiled it: masks as prefixes or regexes, schedules as windows. */
data class Ruleset(
  val schema: Int,
  val compiledAtEpochMs: Long,
  val horizonEndMinute: Long,
  val homeCountry: String,
  val groups: List<Group>,
  /** The groups the shade offers after a stranger's call rang through, most used first. */
  val whereTo: List<GroupChoice> = emptyList(),
  /** The filter-wide «a repeat rings», over every group's own. */
  val repeatPass: RepeatPass = RepeatPass.Off,
) {
  companion object {
    /** The published language's major version this service reads. */
    const val SCHEMA = 2
  }
}
