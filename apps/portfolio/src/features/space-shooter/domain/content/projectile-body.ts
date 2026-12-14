import { assertNever } from '@frozik/utils/assert/assertNever';

import type { ProjectileSpec } from './projectile-spec';

export const NEEDLE_LENGTH = 10;
export const NEEDLE_WIDTH = 3;
/** A bolt's streak of charge reaches this many radii behind its head. */
export const BOLT_TAIL = 3.2;
/** A bolt's bright stroke is this many radii thick. */
const BOLT_THICKNESS = 1.4;
const SHARD = { nose: 1.6, tail: 1.1, halfWidth: 0.7 } as const;
const ROCKET = { length: 11, halfWidth: 1.8 } as const;

/**
 * The solid part of a shot as drawn, its glow left out: a segment along the line of flight,
 * reaching `front` ahead of the shot's point and `back` behind it, thickened by `radius`.
 */
export interface ProjectileBody {
  readonly front: number;
  readonly back: number;
  readonly radius: number;
}

export function bodyOf(spec: ProjectileSpec): ProjectileBody {
  switch (spec.shape) {
    case 'needle':
      return {
        front: NEEDLE_LENGTH - NEEDLE_WIDTH,
        back: NEEDLE_LENGTH - NEEDLE_WIDTH,
        radius: NEEDLE_WIDTH,
      };
    case 'bolt': {
      const radius = (spec.radius * BOLT_THICKNESS) / 2;
      return { front: spec.radius - radius, back: spec.radius * BOLT_TAIL - radius, radius };
    }
    case 'shard': {
      const radius = spec.radius * SHARD.halfWidth;
      return {
        front: spec.radius * SHARD.nose - radius,
        back: spec.radius * SHARD.tail - radius,
        radius,
      };
    }
    case 'rocket': {
      const reach = ROCKET.length / 2 - ROCKET.halfWidth;
      return { front: reach, back: reach, radius: ROCKET.halfWidth };
    }
    case 'orb':
    case 'plasma':
    case 'mine':
    case 'clot':
    case 'shell':
    case 'emp':
      return { front: 0, back: 0, radius: spec.radius };
    default:
      return assertNever(spec.shape);
  }
}
