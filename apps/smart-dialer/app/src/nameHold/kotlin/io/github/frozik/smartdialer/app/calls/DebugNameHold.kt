package io.github.frozik.smartdialer.app.calls

import io.github.frozik.smartdialer.feature.screening.application.NameHold

/**
 * Holds callers whose number is shown for their name, so the wait can be tried before the filter has
 * rules by name. Set from the e2e channel, kept only until the process ends; no release build has it.
 */
object DebugNameHold : NameHold {
  var heldMs = 0L

  override fun ms() = heldMs
}

internal val nameHold: NameHold = DebugNameHold
