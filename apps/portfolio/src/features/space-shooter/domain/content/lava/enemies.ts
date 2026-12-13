import type { EnemySpec } from '../enemy-spec';

/** The lava world's ships. */
export const LAVA_ENEMIES = {
  /** Crosses the field lobbing fireballs that burst into embers. */
  salamander: {
    hp: 12,
    radius: 14,
    credits: 7,
    movement: 'cross-screen',
    weapons: [{ pattern: 'fire-lob', every: 2, delay: 0.8 }],
    drops: 'common',
  },
  /** A mote of an ash swarm, spiralling in and spitting embers. */
  'ash-mote': {
    hp: 3,
    radius: 8,
    credits: 2,
    movement: 'spiral-in',
    weapons: [{ pattern: 'ember-spray', every: 2.2, delay: 1 }],
    drops: 'common',
  },
  /** A heavy crab of cooled magma, armoured in front, fanning plasma. */
  'magma-crab': {
    hp: 40,
    radius: 22,
    credits: 16,
    movement: 'slow-descent',
    weapons: [{ pattern: 'plasma-fan', every: 2.6, delay: 1.2, muzzle: { x: 0, y: 18 } }],
    drops: 'elite',
    frontArmor: 0.5,
  },
  /** A cinder, one of a flock spiralling down and now and then spitting an ember. */
  cinder: {
    hp: 2,
    radius: 8,
    credits: 1,
    movement: 'swirl',
    weapons: [{ pattern: 'ember-spray', every: 5, delay: 2.5 }],
    drops: 'common',
  },
  /** A scorcher: hangs over the field sweeping a tongue of flame. */
  scorcher: {
    hp: 14,
    radius: 17,
    credits: 8,
    movement: 'drop-hover-leave',
    weapons: [{ pattern: 'flame-sweep', every: 3, delay: 1.4, muzzle: { x: 0, y: 16 } }],
    drops: 'common',
  },
} as const satisfies Record<string, EnemySpec>;
