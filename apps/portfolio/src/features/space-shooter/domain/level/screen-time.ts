import { assertNever } from '@frozik/utils/assert/assertNever';
import { clamp } from 'lodash-es';

import { DIVE_APPROACH_SHARE, MOVEMENTS, type MovementRef } from '../content/movements';
import type { DurationSeconds } from '../units';
import type { LevelDefinition } from './level-definition';

type View = LevelDefinition['view'];

/** About how long a ship flying this movement stays in the window, in seconds. */
export function screenSeconds(movement: MovementRef, view: View): DurationSeconds {
  const spec = MOVEMENTS[movement.id];
  const pace = movement.speed ?? 1;
  switch (spec.kind) {
    case 'path':
      return spec.duration / pace;
    case 'hover':
      return spec.hold + (2 * spec.enter[1] * view.height) / (spec.speed * pace);
    case 'dive': {
      const speed = spec.speed * pace;
      const approach = (DIVE_APPROACH_SHARE * view.height) / speed;
      const drop = (1 - DIVE_APPROACH_SHARE) * view.height;
      const dash =
        (Math.sqrt(speed ** 2 + 2 * spec.acceleration * drop) - speed) / spec.acceleration;
      return approach + spec.loiter + spec.telegraph + dash;
    }
    case 'track-player':
      return spec.duration + (spec.height * view.height) / (spec.speed * pace);
    case 'sine-descent':
      return view.height / (spec.speed * pace);
    case 'cross':
      return view.width / (spec.speed * pace);
    default:
      return assertNever(spec);
  }
}

/** The time on screen a ship of catalogue health is meant to have. */
const STANDARD_SECONDS = 10;
const SHARE = { min: 0.35, max: 1.6 } as const;

/**
 * A quick ship is easier to kill and a lingering one harder: its health is scaled by the time it
 * stays in the window against the standard, within bounds.
 */
export function screenToughness(movement: MovementRef, view: View): number {
  return clamp(screenSeconds(movement, view) / STANDARD_SECONDS, SHARE.min, SHARE.max);
}
