import type { ProjectileSpec } from '../projectile-spec';

/** The fleet's shots: laser needles and heavy battery shells. */
export const FLEET_PROJECTILES = {
  'laser-needle': { shape: 'needle', radius: 3, speed: 300, damage: 9, tint: 'red' },
  'battery-shell': { shape: 'orb', radius: 5, speed: 170, damage: 11, tint: 'elite' },
} as const satisfies Record<string, ProjectileSpec>;
