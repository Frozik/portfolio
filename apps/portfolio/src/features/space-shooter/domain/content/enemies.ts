import type { EnemySpec } from './enemy-spec';
import { FLEET_ENEMIES } from './fleet/enemies';
import { ICE_ENEMIES } from './ice/enemies';
import { JUNGLE_ENEMIES } from './jungle/enemies';
import { LAVA_ENEMIES } from './lava/enemies';
import { MARS_ENEMIES } from './mars/enemies';
import { MOON_ENEMIES } from './moon/enemies';
import { NEBULA_ENEMIES } from './nebula/enemies';
import { STATION_ENEMIES } from './station/enemies';
import { VOID_ENEMIES } from './void/enemies';

const ENEMIES_BY_ID = {
  /** A swift, one of a flock of light jets swinging across the window, unarmed. */
  swift: { hp: 1.5, radius: 9, credits: 1, movement: 'arc-sweep', weapons: [], drops: 'common' },
  /** A raider: a twin-gun jet that loops in front of the ship. */
  raider: {
    hp: 7,
    radius: 13,
    credits: 4,
    movement: 'flank-loop',
    weapons: [{ pattern: 'aimed-3', every: 2.4, delay: 1.2, muzzle: { x: 0, y: 12 } }],
    drops: 'common',
  },
  drone: { hp: 2, radius: 10, credits: 1, movement: 'swoop-left', weapons: [], drops: 'common' },
  gunner: {
    hp: 6,
    radius: 13,
    credits: 3,
    movement: 'drop-hover-leave',
    weapons: [{ pattern: 'aimed-3', every: 1.6, delay: 1, muzzle: { x: 0, y: 16 } }],
    drops: 'common',
  },
  fanner: {
    hp: 10,
    radius: 18,
    credits: 5,
    movement: 'slow-descent',
    weapons: [{ pattern: 'fan-5', every: 2.2, delay: 1.2, muzzle: { x: 0, y: 8 } }],
    drops: 'common',
  },
  diver: {
    hp: 4,
    radius: 11,
    credits: 3,
    movement: 'dive-at-player',
    weapons: [],
    drops: 'common',
  },
  miner: {
    hp: 12,
    radius: 14,
    credits: 6,
    movement: 'cross-screen',
    weapons: [
      { pattern: 'mines', every: 1.8, delay: 0.8, muzzle: { x: -14, y: 0 } },
      { pattern: 'mines', every: 1.8, delay: 1.7, muzzle: { x: 14, y: 0 } },
    ],
    drops: 'common',
  },
  armadillo: {
    hp: 30,
    radius: 22,
    credits: 15,
    movement: 'slow-descent',
    weapons: [
      { pattern: 'ring-12', every: 2.5, delay: 1.5 },
      { pattern: 'plasma-lob', every: 3.5, delay: 2.5, muzzle: { x: 0, y: 18 } },
    ],
    drops: 'elite',
    frontArmor: 0.5,
  },
  carrier: {
    hp: 8,
    radius: 13,
    credits: 5,
    movement: 'weave-descent',
    weapons: [],
    drops: 'none',
    carrier: true,
  },
  shadow: {
    hp: 8,
    radius: 12,
    credits: 6,
    movement: 'shadow',
    weapons: [{ pattern: 'needle-3', every: 1.2, delay: 0.8, muzzle: { x: 0, y: 12 } }],
    drops: 'common',
  },
  chopper: {
    hp: 5,
    radius: 13,
    credits: 4,
    movement: 'drop-hover-leave',
    weapons: [{ pattern: 'aimed-single', every: 1.1, delay: 0.9, muzzle: { x: 0, y: 16 } }],
    drops: 'common',
  },
  gunship: {
    hp: 26,
    radius: 22,
    credits: 14,
    movement: 'slow-descent',
    weapons: [
      { pattern: 'rocket-pair', every: 2.8, delay: 1.4, muzzle: { x: 0, y: 10 } },
      { pattern: 'fan-5', every: 2.4, delay: 2.4, muzzle: { x: 0, y: 26 } },
    ],
    drops: 'elite',
  },
  ...MARS_ENEMIES,
  ...NEBULA_ENEMIES,
  ...MOON_ENEMIES,
  ...ICE_ENEMIES,
  ...STATION_ENEMIES,
  ...LAVA_ENEMIES,
  ...JUNGLE_ENEMIES,
  ...FLEET_ENEMIES,
  ...VOID_ENEMIES,
} as const satisfies Record<string, EnemySpec>;

export type EnemyId = keyof typeof ENEMIES_BY_ID;

export const ENEMIES: Readonly<Record<EnemyId, EnemySpec>> = ENEMIES_BY_ID;

/** Whether a look names an enemy of the catalogue (boss parts are looks too). */
export function isEnemyId(look: string): look is EnemyId {
  return look in ENEMIES;
}
