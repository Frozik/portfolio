import type { EnemySpec } from '../enemy-spec';

/** The nebula's ships. */
export const NEBULA_ENEMIES = {
  /** Drifts down slowly and sends a single pulse arc at the player. */
  jelly: {
    hp: 12,
    radius: 16,
    credits: 6,
    movement: 'slow-descent',
    weapons: [{ pattern: 'pulse-single', every: 3.2, delay: 1.2 }],
    drops: 'common',
  },
  /** Zigzags across fast, snapping off pairs of blue bolts. */
  spark: {
    hp: 5,
    radius: 10,
    credits: 4,
    movement: 'zigzag',
    weapons: [{ pattern: 'bolt-blue-pair', every: 1.6, delay: 0.8, muzzle: { x: 0, y: 8 } }],
    drops: 'common',
  },
  /** Crosses the screen sowing ion seeds that burst into sparks. */
  sower: {
    hp: 12,
    radius: 15,
    credits: 7,
    movement: 'cross-screen',
    weapons: [{ pattern: 'ion-seed', every: 1.4, delay: 0.6 }],
    drops: 'common',
  },
  /** The nebula: a wisp of light, one of a flock that spirals and now and then spits a pulse. */
  wisp: {
    hp: 2,
    radius: 8,
    credits: 1,
    movement: 'swirl',
    weapons: [{ pattern: 'pulse-single', every: 4.5, delay: 2 }],
    drops: 'common',
  },
  /** The nebula: a manta that glides on a snaking line, firing ion pairs. */
  manta: {
    hp: 12,
    radius: 18,
    credits: 7,
    movement: 'snake',
    weapons: [{ pattern: 'bolt-blue-pair', every: 2, delay: 1, muzzle: { x: 0, y: 12 } }],
    drops: 'common',
  },
} as const satisfies Record<string, EnemySpec>;
