package io.github.frozik.smartdialer.feature.screening.application

import io.github.frozik.smartdialer.feature.screening.domain.WeeklySchedule

/** A member of a group as the filter's screens list it. */
sealed interface MemberView {
  val id: String

  /** One number, or every number starting with [digits] when [pool]; digits without the plus. */
  data class Number(override val id: String, val digits: String, val pool: Boolean) : MemberView

  data class Contact(override val id: String, val name: String) : MemberView

  /** «Hidden», «foreign» and the like, by the mask's name. */
  data class Special(override val id: String, val mask: String) : MemberView

  /** A name mask as the user wrote it, `*` for any letters: the network's name is held against it. */
  data class Name(override val id: String, val pattern: String) : MemberView

  /** A pattern Calls Filter compiled that no prefix can say. */
  data class Pattern(override val id: String, val regex: String) : MemberView
}

/** A group as the filter's screens show and edit it; [name] is empty for «My contacts» and «Strangers», which [kind] names. */
data class BookGroup(
  val id: String,
  val kind: String,
  val name: String,
  val does: GroupDoes,
  val off: Boolean,
  val members: List<MemberView>,
  val conditional: Boolean,
  /** The SMS a contact the group turns away gets; empty for none. */
  val replyText: String = "",
  /** When the dialer's own schedule puts the group in force; null for always, or for conditions taken from Calls Filter. */
  val schedule: WeeklySchedule? = null,
) {
  val custom: Boolean get() = kind == "CUSTOM"
}

/** Why a number could not be added. */
enum class AddRefusal {
  NOT_A_NUMBER,
  NOT_A_NAME,
}

/** What a group's members are: numbers, pools and name masks, added and removed. */
interface GroupMembers {
  /** `+31612345678`, a local `0612345678`, or a pool `+7986*`. */
  fun addNumber(groupId: String, text: String): AddRefusal?

  /** `доставка*` or `*bank*`: the network's name, case and accents aside; `*` stands for any letters. */
  fun addNameMask(groupId: String, pattern: String): AddRefusal?

  fun removeMember(groupId: String, memberId: String)
}

/**
 * The filter's groups as the dialer edits them. The first edit makes the rules the dialer's own:
 * from then on they are judged by, and Calls Filter's are no longer taken.
 */
interface FilterBook : GroupMembers {
  /** The groups in the order they are weighed; null when there are no rules at all. */
  fun groups(): List<BookGroup>?

  /** Whether the rules in force are the dialer's own, not Calls Filter's. */
  fun own(): Boolean

  fun addGroup(name: String, does: GroupDoes): String

  fun rename(groupId: String, name: String)

  fun setDoes(groupId: String, does: GroupDoes)

  fun setOff(groupId: String, off: Boolean)

  fun delete(groupId: String)

  /** The SMS to a contact the group turns away; blank for none. */
  fun setReply(groupId: String, text: String)

  /** When the group is in force; null for always. */
  fun setSchedule(groupId: String, schedule: WeeklySchedule?)
}
