import { FLEET_PROJECTILES } from './fleet/projectiles';
import { ICE_PROJECTILES } from './ice/projectiles';
import { JUNGLE_PROJECTILES } from './jungle/projectiles';
import { LAVA_PROJECTILES } from './lava/projectiles';
import { MARS_PROJECTILES } from './mars/projectiles';
import { MOON_PROJECTILES } from './moon/projectiles';
import { NEBULA_PROJECTILES } from './nebula/projectiles';
import type { ProjectileSpec } from './projectile-spec';
import { STATION_PROJECTILES } from './station/projectiles';
import { VOID_PROJECTILES } from './void/projectiles';

const PROJECTILES_BY_ID = {
  'orb-small': { shape: 'orb', radius: 4, speed: 150, damage: 8, tint: 'enemy' },
  orb: { shape: 'orb', radius: 6, speed: 130, damage: 12, tint: 'enemy' },
  'orb-large': { shape: 'orb', radius: 9, speed: 100, damage: 20, tint: 'enemy' },
  needle: { shape: 'needle', radius: 3, speed: 260, damage: 10, tint: 'enemy' },
  mine: {
    shape: 'mine',
    radius: 7,
    speed: 26,
    damage: 25,
    tint: 'enemy',
    fuse: 2.6,
    burst: { projectile: 'orb-small', count: 8 },
  },
  'ion-orb': { shape: 'orb', radius: 10, speed: 90, damage: 15, tint: 'ion' },
  plasma: { shape: 'plasma', radius: 8, speed: 110, damage: 22, tint: 'elite' },
  /** The Hunter's energy clot: a quick, lumpy blob of charge. */
  clot: { shape: 'clot', radius: 6, speed: 175, damage: 14, tint: 'ion' },
  /** The Chameleon's amber shard: it flies a moment, then cracks into a ring of splinters. */
  shard: {
    shape: 'shard',
    radius: 6,
    speed: 125,
    damage: 12,
    tint: 'elite',
    fuse: 0.75,
    burst: { projectile: 'splinter', count: 6 },
  },
  splinter: { shape: 'needle', radius: 3, speed: 190, damage: 7, tint: 'elite' },
  rocket: { shape: 'rocket', radius: 4, speed: 170, damage: 18, tint: 'elite', homing: 1.6 },
  ...MARS_PROJECTILES,
  ...NEBULA_PROJECTILES,
  ...MOON_PROJECTILES,
  ...ICE_PROJECTILES,
  ...STATION_PROJECTILES,
  ...LAVA_PROJECTILES,
  ...JUNGLE_PROJECTILES,
  ...FLEET_PROJECTILES,
  ...VOID_PROJECTILES,
} as const satisfies Record<string, ProjectileSpec>;

export type ProjectileId = keyof typeof PROJECTILES_BY_ID;

export const PROJECTILES: Readonly<Record<ProjectileId, ProjectileSpec>> = PROJECTILES_BY_ID;
