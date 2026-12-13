package io.github.frozik.smartdialer.skins.pixel.calllog

import androidx.annotation.DrawableRes
import androidx.annotation.StringRes
import io.github.frozik.smartdialer.feature.calllog.presentation.LoggedKind
import io.github.frozik.smartdialer.skins.pixel.R

/** The arrow Google's log draws for each kind of call, and the kind's name. */
@DrawableRes
internal fun iconOf(kind: LoggedKind): Int = when (kind) {
  LoggedKind.OUTGOING -> R.drawable.pixel_call_made
  LoggedKind.INCOMING -> R.drawable.pixel_call_received
  LoggedKind.MISSED, LoggedKind.REJECTED -> R.drawable.pixel_call_missed
  LoggedKind.BLOCKED -> R.drawable.pixel_block
  LoggedKind.VOICEMAIL -> R.drawable.pixel_voicemail
}

@StringRes
internal fun nameOf(kind: LoggedKind): Int = when (kind) {
  LoggedKind.INCOMING -> R.string.pixel_kind_incoming
  LoggedKind.OUTGOING -> R.string.pixel_kind_outgoing
  LoggedKind.MISSED -> R.string.pixel_kind_missed
  LoggedKind.REJECTED -> R.string.pixel_kind_rejected
  LoggedKind.BLOCKED -> R.string.pixel_kind_blocked
  LoggedKind.VOICEMAIL -> R.string.pixel_kind_voicemail
}
