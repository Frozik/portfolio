import type { ProjectileSpec } from '../projectile-spec';

/** Mars's shots: amber bolts, mortar shells and the grit they burst into. */
export const MARS_PROJECTILES = {
  /** An energy bolt: a quick streak of charge, coloured by its gun. */
  'bolt-amber': { shape: 'bolt', radius: 4, speed: 215, damage: 9, tint: 'amber' },
  /** A mortar shell: lobbed slow, it bursts into grit before it lands. */
  shell: {
    shape: 'shell',
    radius: 6,
    speed: 105,
    damage: 16,
    tint: 'amber',
    fuse: 1.5,
    burst: { projectile: 'grit', count: 8 },
  },
  grit: { shape: 'orb', radius: 3.5, speed: 140, damage: 6, tint: 'amber' },
} as const satisfies Record<string, ProjectileSpec>;
