import type { ProjectileSpec } from '../projectile-spec';

/** The nebula's shots: blue bolts, ion seeds that ripen and burst, and their sparks. */
export const NEBULA_PROJECTILES = {
  'bolt-blue': { shape: 'bolt', radius: 4, speed: 240, damage: 8, tint: 'blue' },
  /** Drifts slow, then bursts into a ring of sparks. */
  'ion-seed': {
    shape: 'orb',
    radius: 8,
    speed: 35,
    damage: 14,
    tint: 'ion',
    fuse: 2.2,
    burst: { projectile: 'ion-spark', count: 8 },
  },
  'ion-spark': { shape: 'orb', radius: 3.5, speed: 120, damage: 6, tint: 'ion' },
} as const satisfies Record<string, ProjectileSpec>;
