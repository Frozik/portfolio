package io.github.frozik.callsfilter.screening.adapters.android

import io.github.frozik.callsfilter.screening.adapters.proto.Decoded
import io.github.frozik.callsfilter.screening.adapters.proto.RulesetDecoder
import io.github.frozik.callsfilter.screening.adapters.proto.RulesetFailure
import io.github.frozik.callsfilter.screening.application.RulesetLoad
import io.github.frozik.callsfilter.screening.application.RulesetSource

/** Where the published ruleset's bytes are kept: each write gets a new version. */
interface RulesetRow {
  /** The version of the bytes kept; `null` when none are. */
  fun version(): Long?

  fun bytes(): ByteArray?

  fun write(bytes: ByteArray)

  fun clear()
}

/**
 * The ruleset the app publishes and the service reads, decoded again only when a new one is
 * written. One of another schema is dropped: the app compiles the ruleset again from the group
 * book at its next start, so there is nothing to migrate — until then every call passes.
 */
class RulesetStore(private val row: RulesetRow) : RulesetSource {
  private var cached: Pair<Long, RulesetLoad>? = null

  @Synchronized
  override fun current(): RulesetLoad {
    val version = row.version() ?: return RulesetLoad.Missing
    cached?.takeIf { it.first == version }?.let { return it.second }
    val bytes = row.bytes() ?: return RulesetLoad.Missing
    val load =
      when (val decoded = RulesetDecoder.decode(bytes)) {
        is Decoded.Ok -> RulesetLoad.Loaded(decoded.ruleset)

        is Decoded.Failed ->
          when (val failure = decoded.failure) {
            is RulesetFailure.Unreadable -> RulesetLoad.Failed(failure.reason)

            is RulesetFailure.UnknownSchema -> {
              row.clear()
              RulesetLoad.Missing
            }
          }
      }
    cached = version to load
    return load
  }

  @Synchronized
  fun publish(bytes: ByteArray) {
    row.write(bytes)
    cached = null
  }
}
