import type { ProjectileSpec } from '../projectile-spec';

/** The lava world's shots: fireballs that burst into embers, and the embers. */
export const LAVA_PROJECTILES = {
  fireball: {
    shape: 'plasma',
    radius: 7,
    speed: 120,
    damage: 14,
    tint: 'elite',
    fuse: 1.5,
    burst: { projectile: 'ember', count: 6 },
  },
  ember: { shape: 'orb', radius: 3.5, speed: 150, damage: 6, tint: 'elite' },
} as const satisfies Record<string, ProjectileSpec>;
