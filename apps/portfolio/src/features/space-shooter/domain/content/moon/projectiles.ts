import type { ProjectileSpec } from '../projectile-spec';

/** The moon's shots: red bolts and EMP charges. */
export const MOON_PROJECTILES = {
  'bolt-red': { shape: 'bolt', radius: 4, speed: 230, damage: 10, tint: 'red' },
  /** Drifts a moment, then goes off in a ring that numbs the ship's controls for a second. */
  'emp-bomb': {
    shape: 'emp',
    radius: 7,
    speed: 70,
    damage: 6,
    tint: 'blue',
    fuse: 1.6,
    emp: { radius: 80, stun: 1 },
  },
} as const satisfies Record<string, ProjectileSpec>;
