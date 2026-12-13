package io.github.frozik.smartdialer.app.calls

import io.github.frozik.smartdialer.feature.calllog.application.CallLogSource
import io.github.frozik.smartdialer.feature.calllog.application.FilterMarks
import io.github.frozik.smartdialer.feature.calllog.domain.CallKind
import io.github.frozik.smartdialer.feature.calllog.domain.CallLogEntry
import io.github.frozik.smartdialer.feature.screening.application.GroupMembership
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map

private const val CALLS_SHOWN = 100

/**
 * A group's calls, as Calls Filter listed them: the incoming calls of the phone's log whose caller
 * the rules file under the group now, whoever screened them, with the dialer's own verdict where it
 * judged the call. The call log and the filter meet only here.
 */
class GroupCalls(private val log: CallLogSource, private val membership: GroupMembership, private val marks: FilterMarks) {
  fun of(groupId: String): Flow<List<CallLogEntry>> = log.entries().map { entries ->
    val groupsOf = HashMap<String?, List<String>>()
    val calls = entries.filter { it.kind != CallKind.OUTGOING && groupId in groupsOf.getOrPut(it.number) { membership.groupsOf(it.number) } }.take(CALLS_SHOWN)
    val found = marks.marks(calls.map { it.at.toEpochMilli() })
    calls.map { it.copy(mark = found[it.at.toEpochMilli()]) }
  }.flowOn(Dispatchers.IO)
}
