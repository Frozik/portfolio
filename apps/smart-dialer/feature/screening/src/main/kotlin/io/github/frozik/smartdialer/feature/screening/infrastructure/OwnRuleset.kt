package io.github.frozik.smartdialer.feature.screening.infrastructure

import android.content.Context
import android.util.Log
import com.google.i18n.phonenumbers.NumberParseException
import com.google.i18n.phonenumbers.PhoneNumberUtil
import io.github.frozik.callfilter.domain.NameNormalizer
import io.github.frozik.callfilter.domain.Ruleset
import io.github.frozik.callfilter.infrastructure.Decoded
import io.github.frozik.callfilter.infrastructure.RulesetDecoder
import io.github.frozik.callsfilter.screening.wire.Action
import io.github.frozik.callsfilter.screening.wire.Conditions
import io.github.frozik.callsfilter.screening.wire.Group
import io.github.frozik.callsfilter.screening.wire.GroupKind
import io.github.frozik.callsfilter.screening.wire.Member
import io.github.frozik.callsfilter.screening.wire.NameField
import io.github.frozik.callsfilter.screening.wire.NameMatch
import io.github.frozik.callsfilter.screening.wire.NumberPrefix
import io.github.frozik.callsfilter.screening.wire.Policy
import io.github.frozik.callsfilter.screening.wire.Window
import io.github.frozik.smartdialer.feature.screening.application.AddRefusal
import io.github.frozik.smartdialer.feature.screening.application.BookGroup
import io.github.frozik.smartdialer.feature.screening.application.FilterBook
import io.github.frozik.smartdialer.feature.screening.application.GroupDoes
import io.github.frozik.smartdialer.feature.screening.application.MemberView
import io.github.frozik.smartdialer.feature.screening.application.RulesetSource
import io.github.frozik.smartdialer.feature.screening.domain.WeeklySchedule
import java.io.File
import java.io.IOException
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneOffset
import java.util.UUID
import io.github.frozik.callsfilter.screening.wire.Ruleset as WireRuleset

private const val LOG_TAG = "SmartDialerScreening"

/** How far ahead a schedule is baked into windows, and how close to the end it is baked again. */
private const val BAKED_DAYS = 400
private const val REBAKE_DAYS = 60
private const val MINUTES_PER_DAY = 24 * 60L
private const val SECONDS_PER_MINUTE = 60L

/** In a name mask, any letters. */
private const val ANY_LETTERS = '*'

/** What a name keeps literal in its regex. */
private const val REGEX_SPECIALS = "\\.[]{}()<>*+-=!?^$|"

/** A pool's mark: `+7986*` is every number starting with 7986. */
private const val POOL = '*'

/**
 * The rules in force: the dialer's own once it edited them, else the ones taken from Calls Filter.
 * Edits work on the published protobuf itself, so whatever this version does not read — colours,
 * ranks, notification modes — survives them; decisions read the decoded form.
 */
class OwnRuleset(context: Context, private val imported: ImportedRuleset, private val homeCountry: () -> String) :
  RulesetSource,
  FilterBook {
  private val file = File(context.applicationContext.createDeviceProtectedStorageContext().filesDir, "own-ruleset.pb")
  private val schedules = context.applicationContext.createDeviceProtectedStorageContext().getSharedPreferences("own_schedules", Context.MODE_PRIVATE)
  private val util = PhoneNumberUtil.getInstance()
  private var cached: Pair<ByteArray, Ruleset?>? = null

  @Synchronized
  override fun current(): Ruleset? {
    val bytes = ownBytes() ?: return imported.current()
    cached?.takeIf { it.first.contentEquals(bytes) }?.let { return it.second }
    val ruleset = (RulesetDecoder.decode(bytes) as? Decoded.Ok)?.ruleset
    cached = bytes to ruleset
    return ruleset
  }

  override fun own(): Boolean = file.exists()

  /** Drops the dialer's own rules: Calls Filter's are judged by again. */
  @Synchronized
  fun forget() {
    file.delete()
    cached = null
  }

  @Synchronized
  override fun groups(): List<BookGroup>? = wire()?.groupsList?.map(::view)

  override fun addGroup(name: String, does: GroupDoes): String {
    val id = UUID.randomUUID().toString()
    edit { rules ->
      val group =
        Group.newBuilder().setId(id).setKind(GroupKind.GROUP_KIND_CUSTOM).setName(name.trim()).setCreatedAtEpochMs(System.currentTimeMillis())
          .setPolicy(Policy.newBuilder().setAction(actionOf(does)))
      val firstFixed = rules.groupsList.indexOfFirst { it.kind != GroupKind.GROUP_KIND_CUSTOM }.takeIf { it >= 0 } ?: rules.groupsCount
      rules.addGroups(firstFixed, group)
    }
    return id
  }

  override fun rename(groupId: String, name: String) = group(groupId) { it.setName(name.trim()) }

  override fun setDoes(groupId: String, does: GroupDoes) = group(groupId) { it.setPolicy(it.policy.toBuilder().setAction(actionOf(does))) }

  override fun setOff(groupId: String, off: Boolean) = group(groupId) { it.setOff(off) }

  override fun delete(groupId: String) = edit { rules ->
    val index = rules.groupsList.indexOfFirst { it.id == groupId && it.kind == GroupKind.GROUP_KIND_CUSTOM }
    if (index >= 0) rules.removeGroups(index)
  }

  override fun addNumber(groupId: String, text: String): AddRefusal? {
    val prefix = prefixOf(text) ?: return AddRefusal.NOT_A_NUMBER
    group(groupId) { it.addInclude(Member.newBuilder().setId(UUID.randomUUID().toString()).setNumberPrefix(prefix)) }
    return null
  }

  override fun addNameMask(groupId: String, pattern: String): AddRefusal? {
    val normalized = NameNormalizer.normalize(pattern)
    if (normalized.all { it == ANY_LETTERS || it == ' ' }) return AddRefusal.NOT_A_NAME
    val regex = normalized.split(ANY_LETTERS).joinToString(".*") { part -> part.map { char -> if (char in REGEX_SPECIALS) "\\$char" else "$char" }.joinToString("") }
    val mask = NameMatch.newBuilder().setRegex(regex).setField(NameField.NAME_FIELD_CALLER)
    group(groupId) { it.addInclude(Member.newBuilder().setId(UUID.randomUUID().toString()).setNameMatch(mask)) }
    return null
  }

  override fun setSchedule(groupId: String, schedule: WeeklySchedule?) {
    if (schedule == null) schedules.edit().remove(groupId).apply() else schedules.edit().putString(groupId, schedule.stored()).apply()
    edit { rules -> bake(rules, groupId, schedule) }
  }

  /** Bakes the dialer's schedules again once fewer than [REBAKE_DAYS] days of them are left. */
  fun rebakeIfDue() {
    val rules = wire() ?: return
    if (schedules.all.isEmpty() || rules.horizonEndMinute - floatingMinuteNow() > REBAKE_DAYS * MINUTES_PER_DAY) return
    edit { builder -> schedules.all.forEach { (groupId, stored) -> bake(builder, groupId, WeeklySchedule.parse(stored as String)) } }
  }

  override fun setReply(groupId: String, text: String) = group(groupId) { it.setAutoReplyText(text.trim()) }

  override fun removeMember(groupId: String, memberId: String) = group(groupId) { group ->
    val index = group.includeList.indexOfFirst { it.id == memberId }
    if (index >= 0) group.removeInclude(index)
  }

  /** A number as Calls Filter keys it: E.164 digits without the plus; a pool keeps the digits typed. */
  private fun prefixOf(text: String): NumberPrefix? {
    val typed = text.trim()
    val pool = typed.endsWith(POOL)
    val digits =
      if (pool) {
        typed.removeSuffix(POOL.toString()).filter(Char::isDigit)
      } else {
        try {
          util.format(util.parse(typed, homeCountry()), PhoneNumberUtil.PhoneNumberFormat.E164).removePrefix("+")
        } catch (unparsable: NumberParseException) {
          null.also { Log.i(LOG_TAG, "not a number: ${unparsable.errorType}") }
        }
      }
    return digits?.takeIf { it.isNotEmpty() }?.let { NumberPrefix.newBuilder().setDigits(it).setExact(!pool).build() }
  }

  private fun group(groupId: String, change: (Group.Builder) -> Unit) = edit { rules ->
    val index = rules.groupsList.indexOfFirst { it.id == groupId }
    if (index >= 0) rules.setGroups(index, rules.getGroups(index).toBuilder().also(change))
  }

  @Synchronized
  private fun edit(change: (WireRuleset.Builder) -> Unit) {
    val rules = (wire() ?: skeleton()).toBuilder()
    change(rules)
    rules.setCompiledAtEpochMs(System.currentTimeMillis())
    try {
      val next = File(file.parentFile, "${file.name}.new")
      next.writeBytes(rules.build().toByteArray())
      check(next.renameTo(file)) { "the rules could not be put in place" }
    } catch (failed: IOException) {
      Log.w(LOG_TAG, "the rules could not be kept", failed)
    }
  }

  private fun wire(): WireRuleset? = (ownBytes() ?: imported.bytes())?.let {
    try {
      WireRuleset.parseFrom(it).takeIf { rules -> rules.schema == Ruleset.SCHEMA }
    } catch (unreadable: com.google.protobuf.InvalidProtocolBufferException) {
      null.also { _ -> Log.w(LOG_TAG, "the rules do not parse", unreadable) }
    }
  }

  private fun ownBytes(): ByteArray? = file.takeIf { it.exists() }?.readBytes()

  /** No rules anywhere yet: the address book and strangers both ring. */
  private fun skeleton(): WireRuleset {
    val pass = Policy.newBuilder().setAction(Action.ACTION_PASS)
    return WireRuleset.newBuilder()
      .setSchema(Ruleset.SCHEMA)
      .setHomeCountry(homeCountry())
      .addGroups(Group.newBuilder().setId("my-contacts").setKind(GroupKind.GROUP_KIND_MY_CONTACTS).setPolicy(pass))
      .addGroups(Group.newBuilder().setId("strangers").setKind(GroupKind.GROUP_KIND_STRANGERS).setPolicy(pass))
      .build()
  }

  private fun view(group: Group) = BookGroup(
    id = group.id,
    kind = group.kind.name.removePrefix("GROUP_KIND_"),
    name = group.name,
    does = if (group.policy.action == Action.ACTION_BLOCK) GroupDoes.REJECTS else GroupDoes.RINGS,
    off = group.off,
    members = group.includeList.mapNotNull(::memberView),
    conditional = group.policy.hasConditions(),
    replyText = group.autoReplyText,
    schedule = schedules.getString(group.id, null)?.let(WeeklySchedule::parse),
  )
}

/** The group's conditions from its schedule, [BAKED_DAYS] days ahead; the ruleset's horizon moves with the bake. */
private fun bake(rules: WireRuleset.Builder, groupId: String, schedule: WeeklySchedule?) {
  val index = rules.groupsList.indexOfFirst { it.id == groupId }
  if (index < 0) return
  val group = rules.getGroups(index).toBuilder()
  val policy = group.policy.toBuilder()
  if (schedule == null) {
    policy.clearConditions()
  } else {
    val windows = schedule.windows(LocalDate.now().minusDays(1), BAKED_DAYS)
    policy.setConditions(
      Conditions.newBuilder().setHasSchedule(true).addAllWindows(
        windows.map { (from, to) ->
          Window.newBuilder().setFromMinute(from).setToMinute(to).build()
        },
      ),
    )
    rules.setHorizonEndMinute(maxOf(rules.horizonEndMinute, windows.maxOfOrNull { it.second } ?: 0))
  }
  rules.setGroups(index, group.setPolicy(policy))
}

private fun floatingMinuteNow(): Long = LocalDateTime.now().toEpochSecond(ZoneOffset.UTC) / SECONDS_PER_MINUTE

private fun actionOf(does: GroupDoes) = if (does == GroupDoes.REJECTS) Action.ACTION_BLOCK else Action.ACTION_PASS

private fun memberView(member: Member): MemberView? = when (member.kindCase) {
  Member.KindCase.NUMBER_PREFIX -> MemberView.Number(member.id, member.numberPrefix.digits, pool = !member.numberPrefix.exact)
  Member.KindCase.CONTACT -> MemberView.Contact(member.id, member.contact.numbersList.firstOrNull()?.let { "+$it" } ?: member.contact.lookupKey)
  Member.KindCase.SPECIAL -> MemberView.Special(member.id, member.special.name.removePrefix("SPECIAL_MASK_"))
  Member.KindCase.NUMBER_REGEX -> MemberView.Pattern(member.id, member.numberRegex)
  Member.KindCase.NAME_MATCH -> MemberView.Name(member.id, member.nameMatch.regex.replace(".*", ANY_LETTERS.toString()).replace("\\", ""))
  else -> null
}
