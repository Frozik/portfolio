/** Pixels of slow travel for one step. */
const PIXELS_PER_STEP = 6;
/** The speed, in pixels per millisecond, from which every step of travel starts to count double. */
const ACCELERATION_SPEED = 0.4;
/** The fastest flick crosses about a tenth of the dial per step: 2 hours, 6 minutes, 100 milliseconds. */
const DIAL_FRACTION_PER_STEP = 10;
/** A pointer that has moved less than this is a click, not a drag. */
export const SCRUB_THRESHOLD_PX = 4;

export interface IScrubStep {
  /** Whole steps to take now: up is positive. */
  readonly steps: number;
  /** Travel short of a whole step, carried into the next move. */
  readonly remainder: number;
}

/**
 * Turns a vertical pointer move into steps of a unit whose dial holds `dialSize` values.
 * A slow move steps one at a time; the faster the move, the more each pixel is worth.
 */
export function scrubStep(
  remainder: number,
  deltaY: number,
  elapsedMs: number,
  dialSize: number
): IScrubStep {
  const speed = Math.abs(deltaY) / Math.max(elapsedMs, 1);
  const maxGain = Math.max(1, dialSize / DIAL_FRACTION_PER_STEP);
  const gain = Math.min(maxGain, 1 + (speed / ACCELERATION_SPEED) ** 2);
  const travel = remainder - (deltaY * gain) / PIXELS_PER_STEP;
  const steps = Math.trunc(travel);

  return { steps, remainder: travel - steps };
}
