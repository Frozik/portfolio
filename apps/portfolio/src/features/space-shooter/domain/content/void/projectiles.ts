import type { ProjectileSpec } from '../projectile-spec';

/** The anomaly's shots: violet bolts and gravity wells that drag the ship in. */
export const VOID_PROJECTILES = {
  'bolt-void': { shape: 'bolt', radius: 4, speed: 240, damage: 10, tint: 'ion' },
  'grav-mine': {
    shape: 'emp',
    radius: 9,
    speed: 35,
    damage: 14,
    tint: 'ion',
    fuse: 4,
    pull: { radius: 130, strength: 75 },
    burst: { projectile: 'ion-spark', count: 8 },
  },
} as const satisfies Record<string, ProjectileSpec>;
