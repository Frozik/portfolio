package io.github.frozik.smartdialer.app.e2e

import io.github.frozik.callsfilter.screening.wire.Action
import io.github.frozik.callsfilter.screening.wire.Group
import io.github.frozik.callsfilter.screening.wire.GroupKind
import io.github.frozik.callsfilter.screening.wire.Member
import io.github.frozik.callsfilter.screening.wire.NumberPrefix
import io.github.frozik.callsfilter.screening.wire.Policy
import io.github.frozik.callsfilter.screening.wire.Ruleset

private const val RULESET_SCHEMA = 2

/** The groups' ages: the older group wins a tie, as in Calls Filter. */
private const val BLOCKED_CREATED = 1L
private const val CONTACTS_CREATED = 2L
private const val STRANGERS_CREATED = 3L

/** The filter's commands: the rules in force, and what its replies and its summary counted; null for another command. */
internal fun filterCommand(
  context: android.content.Context,
  graph: io.github.frozik.smartdialer.app.AppGraph,
  command: String?,
  intent: android.content.Intent,
): org.json.JSONObject? = when (command) {
  "ruleset" -> installRuleset(graph, intent.getStringExtra("number"), intent.getStringExtra("reply"))

  "auto-replies" -> org.json.JSONObject().put("answered", graph.autoReplies.answered())

  "rejections" -> org.json.JSONObject().put("count", graph.rejections.count())

  "one-ring" -> {
    graph.shellScreens.menu.settings.switches.oneRing.write(intent.getBooleanExtra("on", false))
    org.json.JSONObject().put("on", true)
  }

  "redial-busy" -> {
    io.github.frozik.smartdialer.feature.call.infrastructure.AutoRedial(
      context,
    ).unanswered(android.net.Uri.fromParts("tel", intent.getStringExtra("number"), null), android.telecom.DisconnectCause.BUSY)
    org.json.JSONObject().put("scheduled", true)
  }

  "auto-redial" -> {
    graph.shellScreens.menu.settings.switches.autoRedial.write(intent.getBooleanExtra("on", false))
    if (!intent.getBooleanExtra("on", false)) io.github.frozik.smartdialer.feature.call.infrastructure.AutoRedial(context).cancel()
    org.json.JSONObject().put("on", true)
  }

  "face-down" -> {
    graph.shellScreens.menu.settings.switches.faceDown.write(intent.getBooleanExtra("on", false))
    org.json.JSONObject().put("on", graph.faceDownSilences)
  }

  "speed-dial" -> {
    graph.shellScreens.menu.settings.setSpeedDial(intent.getStringExtra("key").orEmpty().first(), intent.getStringExtra("number").orEmpty())
    org.json.JSONObject().put("set", true)
  }

  else -> null
}

/** Puts in force a ruleset turning [blocked] away, or none without a number. */
internal fun installRuleset(graph: io.github.frozik.smartdialer.app.AppGraph, blocked: String?, reply: String? = null): org.json.JSONObject {
  val bytes = blocked?.let { blockingRuleset(it, reply) } ?: ByteArray(0)
  graph.ownRuleset.forget()
  graph.filterPause.resume()
  graph.importedRuleset.install(bytes)
  return org.json.JSONObject().put("installed", bytes.size)
}

/**
 * A ruleset as Calls Filter compiles it: a group turning away one number, contacts and strangers let
 * through. With a [reply], the group answers by SMS, and the number is taken out of «My contacts», as
 * Calls Filter does when it moves a contact.
 */
internal fun blockingRuleset(number: String, reply: String? = null): ByteArray {
  val pass = Policy.newBuilder().setAction(Action.ACTION_PASS).build()
  val block =
    Group.newBuilder()
      .setId("blocked")
      .setKind(GroupKind.GROUP_KIND_CUSTOM)
      .setCreatedAtEpochMs(BLOCKED_CREATED)
      .setPolicy(Policy.newBuilder().setAction(Action.ACTION_BLOCK))
      .addInclude(Member.newBuilder().setId("m1").setNumberPrefix(NumberPrefix.newBuilder().setDigits(number.removePrefix("+")).setExact(true)))
      .setAutoReplyText(reply.orEmpty())
  val contacts = Group.newBuilder().setId("contacts").setKind(GroupKind.GROUP_KIND_MY_CONTACTS).setCreatedAtEpochMs(CONTACTS_CREATED).setPolicy(pass)
  if (reply != null) contacts.addExclude(Member.newBuilder().setId("x1").setNumberPrefix(NumberPrefix.newBuilder().setDigits(number.removePrefix("+")).setExact(true)))
  return Ruleset.newBuilder()
    .setSchema(RULESET_SCHEMA)
    .setHomeCountry("NL")
    .addGroups(block)
    .addGroups(contacts)
    .addGroups(Group.newBuilder().setId("strangers").setKind(GroupKind.GROUP_KIND_STRANGERS).setCreatedAtEpochMs(STRANGERS_CREATED).setPolicy(pass))
    .build()
    .toByteArray()
}
