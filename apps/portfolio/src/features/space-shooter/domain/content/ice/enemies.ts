import type { EnemySpec } from '../enemy-spec';

/** The ice moon's ships. */
export const ICE_ENEMIES = {
  /** A tumbling crystal that flicks ice needles and cracks into three chips diving at the player when shot. */
  shardling: {
    hp: 10,
    radius: 14,
    credits: 5,
    movement: 'tumble',
    weapons: [{ pattern: 'needle-aimed', every: 2.6, delay: 1, muzzle: { x: 0, y: 10 } }],
    drops: 'common',
    splitsInto: { enemy: 'chip', count: 3 },
  },
  chip: { hp: 2, radius: 7, credits: 1, movement: 'dive-at-player', weapons: [], drops: 'none' },
  /** Hangs still and sends frost bolts that slow the ship. */
  cryo: {
    hp: 10,
    radius: 13,
    credits: 6,
    movement: 'drop-hover-leave',
    weapons: [{ pattern: 'frost-pair', every: 2, delay: 0.9, muzzle: { x: 0, y: 12 } }],
    drops: 'common',
  },
  /** Slow and heavy behind an ice shield, fanning needles. */
  'frost-guard': {
    hp: 32,
    radius: 20,
    credits: 14,
    movement: 'slow-descent',
    weapons: [{ pattern: 'needle-fan-5', every: 2.2, delay: 1.2, muzzle: { x: 0, y: 18 } }],
    drops: 'elite',
    frontArmor: 0.6,
  },
  /** A snowflake, one of a flock that spirals down the window, unarmed. */
  snowflake: { hp: 2, radius: 9, credits: 1, movement: 'swirl', weapons: [], drops: 'common' },
  /** A frost lancer: loops in front of the ship and sweeps a freezing beam. */
  'frost-lancer': {
    hp: 12,
    radius: 15,
    credits: 7,
    movement: 'flank-loop',
    weapons: [{ pattern: 'laser-short', every: 2.8, delay: 1.4, muzzle: { x: 0, y: 14 } }],
    drops: 'common',
  },
} as const satisfies Record<string, EnemySpec>;
