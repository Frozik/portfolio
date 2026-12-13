import type { ProjectileSpec } from '../projectile-spec';

/** The ice moon's shots: frost bolts that slow the ship, and ice needles. */
export const ICE_PROJECTILES = {
  'frost-bolt': { shape: 'bolt', radius: 5, speed: 170, damage: 7, tint: 'frost', chill: 2 },
  'ice-needle': { shape: 'needle', radius: 3, speed: 220, damage: 7, tint: 'frost' },
} as const satisfies Record<string, ProjectileSpec>;
