import type { ProjectileSpec } from '../projectile-spec';

/** The jungle's shots: thorns, green bolts, and spores that ripen and burst. */
export const JUNGLE_PROJECTILES = {
  thorn: { shape: 'needle', radius: 3, speed: 230, damage: 7, tint: 'green' },
  'bolt-green': { shape: 'bolt', radius: 4, speed: 230, damage: 9, tint: 'green' },
  spore: {
    shape: 'orb',
    radius: 9,
    speed: 30,
    damage: 12,
    tint: 'green',
    fuse: 2.6,
    burst: { projectile: 'spore-mote', count: 6 },
  },
  'spore-mote': { shape: 'orb', radius: 3.5, speed: 110, damage: 5, tint: 'green' },
} as const satisfies Record<string, ProjectileSpec>;
