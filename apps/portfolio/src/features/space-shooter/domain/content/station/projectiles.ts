import type { ProjectileSpec } from '../projectile-spec';

/** The mining station's shots: dropped cargo crates that burst into grit, and press slugs. */
export const STATION_PROJECTILES = {
  crate: {
    shape: 'shell',
    radius: 7,
    speed: 40,
    damage: 14,
    tint: 'amber',
    fuse: 1.8,
    burst: { projectile: 'grit', count: 10 },
  },
  slug: { shape: 'orb', radius: 7, speed: 150, damage: 14, tint: 'elite' },
} as const satisfies Record<string, ProjectileSpec>;
