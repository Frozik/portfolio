package io.github.frozik.smartdialer.feature.call.domain

/** Gravity along the screen's normal above this: the screen faces up; below its negative: down. */
private const val FACING = 7f

/** A flip from screen up to screen down: only a flip counts, not a phone already lying face down. */
class FlipWatch {
  private var sawFaceUp = false

  /** Gravity along the screen's normal, m/s²; true at the moment the phone lands face down after facing up. */
  fun flipped(gravityZ: Float): Boolean {
    if (gravityZ > FACING) sawFaceUp = true
    if (gravityZ >= -FACING || !sawFaceUp) return false
    sawFaceUp = false
    return true
  }
}
