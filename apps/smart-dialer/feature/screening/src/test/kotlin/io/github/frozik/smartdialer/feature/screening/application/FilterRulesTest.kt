package io.github.frozik.smartdialer.feature.screening.application

import io.github.frozik.callfilter.domain.Action
import io.github.frozik.callfilter.domain.CalendarMode
import io.github.frozik.callfilter.domain.CalendarRule
import io.github.frozik.callfilter.domain.CalendarSource
import io.github.frozik.callfilter.domain.Caller
import io.github.frozik.callfilter.domain.Conditions
import io.github.frozik.callfilter.domain.EventFilter
import io.github.frozik.callfilter.domain.Group
import io.github.frozik.callfilter.domain.GroupKind
import io.github.frozik.callfilter.domain.Member
import io.github.frozik.callfilter.domain.MemberSet
import io.github.frozik.callfilter.domain.Moment
import io.github.frozik.callfilter.domain.Ruleset
import org.junit.Assert.assertEquals
import org.junit.Test

class FilterRulesTest {
  private fun group(id: String, kind: GroupKind, action: Action, include: List<Member> = emptyList(), created: Long) = Group(
    id, kind,
    MemberSet(
      include,
    ),
    MemberSet(
      emptyList(),
    ),
    excludeMyContacts = false, action = action, conditions = null, repeatWindowMinutes = 0, off = false, createdAtEpochMs = created, autoReplyText = "", name = id,
  )

  private val ruleset =
    Ruleset(
      schema = Ruleset.SCHEMA,
      compiledAtEpochMs = 0,
      horizonEndMinute = Long.MAX_VALUE,
      homeCountry = "NL",
      groups =
      listOf(
        group("blocked", GroupKind.CUSTOM, Action.BLOCK, listOf(Member.Prefix("31850000001", exact = true)), created = 1),
        group("contacts", GroupKind.MY_CONTACTS, Action.PASS, created = 2),
        group("strangers", GroupKind.STRANGERS, Action.PASS, created = 3),
      ),
    )

  private val moments =
    object : MomentSource {
      override fun now() = Moment(epochMs = 1_000_000, localMinute = 1_000)

      override fun networkCountry() = "NL"
    }

  private fun rules(source: RulesetSource) = FilterRules(source, { raw, _ -> Caller(raw?.removePrefix("+"), "NL", null, null) }, { _, _ -> null }, moments)

  @Test
  fun `a number in a blocking group is turned away, by that group`() {
    assertEquals(Judgement("blocked", letsThrough = false), rules { ruleset }.judge("+31850000001", null))
  }

  @Test
  fun `a stranger outside every custom group rings`() {
    assertEquals(Judgement("strangers", letsThrough = true), rules { ruleset }.judge("+31850000002", null))
  }

  @Test
  fun `a call is filed under the group that takes its caller, and a stranger under the strangers`() {
    assertEquals(listOf("blocked"), rules { ruleset }.groupsOf("+31850000001"))
    assertEquals(listOf("strangers"), rules { ruleset }.groupsOf("+31850000002"))
  }

  @Test
  fun `without a ruleset a call is filed under no group`() {
    assertEquals(emptyList<String>(), rules { null }.groupsOf("+31850000001"))
  }

  @Test
  fun `without a ruleset there is nothing to judge by`() {
    assertEquals(null, rules { null }.judge("+31850000001", null))
  }

  @Test
  fun `a group in force except during meetings lets its caller ring while the live calendar has one`() {
    val meeting =
      CalendarRule(
        CalendarMode.EXCEPT_EVENTS,
        EventFilter(skipDeclined = true, includeAllDay = false, minutesBefore = 0, minutesAfter = 0),
        CalendarSource.Device("t", "a", "Work"),
        bakedEvents = emptyList(),
      )
    val busy = ruleset.copy(
      groups = ruleset.groups.map {
        if (it.id ==
          "blocked"
        ) {
          it.copy(conditions = Conditions(hasSchedule = false, windows = emptyList(), calendars = listOf(meeting)))
        } else {
          it
        }
      },
    )
    val rules = FilterRules({ busy }, { raw, _ -> Caller(raw?.removePrefix("+"), "NL", null, null) }, { _, _ -> null }, moments, calendar = { _, _ -> true })

    assertEquals(Judgement("strangers", letsThrough = true), rules.judge("+31850000001", null))
  }
}
