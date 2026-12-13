import { isNil } from 'lodash-es';

/** Tab-switch stalls must not be replayed. */
const MAX_TICKS_PER_FRAME = 4;

export interface IFixedStepSimulation {
  /** Runs as many fixed steps as the frame clock has earned since the previous call. */
  advance(timeSeconds: number): void;
}

/** Steps run only while `isRunning`; time that passes while stopped is dropped, never replayed. */
export function createFixedStepSimulation({
  ticksPerSecond,
  isRunning,
  step,
}: {
  readonly ticksPerSecond: number;
  readonly isRunning: () => boolean;
  readonly step: () => void;
}): IFixedStepSimulation {
  const secondsPerTick = 1 / ticksPerSecond;
  const maxAccumulatedSeconds = MAX_TICKS_PER_FRAME * secondsPerTick;
  let accumulatedSeconds = 0;
  let previousTimeSeconds: number | undefined;

  return {
    advance(timeSeconds: number): void {
      const elapsedSeconds = isNil(previousTimeSeconds) ? 0 : timeSeconds - previousTimeSeconds;
      previousTimeSeconds = timeSeconds;

      if (!isRunning()) {
        accumulatedSeconds = 0;

        return;
      }

      accumulatedSeconds = Math.min(accumulatedSeconds + elapsedSeconds, maxAccumulatedSeconds);

      while (accumulatedSeconds >= secondsPerTick) {
        step();
        accumulatedSeconds -= secondsPerTick;
      }
    },
  };
}
