import type { EnemySpec } from '../enemy-spec';

/** The jungle's creatures and craft. */
export const JUNGLE_ENEMIES = {
  /** Swoops in in swarms, stinging with thorns. */
  hornet: {
    hp: 4,
    radius: 9,
    credits: 2,
    movement: 'swoop-left',
    weapons: [{ pattern: 'sting', every: 1.6, delay: 0.7 }],
    drops: 'common',
  },
  /** Drifts down shedding spores that ripen and burst. */
  sporer: {
    hp: 14,
    radius: 16,
    credits: 7,
    movement: 'slow-descent',
    weapons: [{ pattern: 'spore-cloud', every: 2.2, delay: 1 }],
    drops: 'common',
  },
  /** Shadows the player from above, blending into the canopy while it keeps still. */
  stalker: {
    hp: 12,
    radius: 14,
    credits: 8,
    movement: 'shadow',
    weapons: [{ pattern: 'bolt-green-pair', every: 2.4, delay: 1.2, muzzle: { x: 0, y: 12 } }],
    drops: 'common',
    hides: true,
  },
  /** A gnat, one of a swarm snaking down the window, unarmed. */
  gnat: { hp: 1.5, radius: 7, credits: 1, movement: 'snake', weapons: [], drops: 'common' },
  /** A mantis: drops in at the ship and spits a fan of thorns before it strikes. */
  mantis: {
    hp: 12,
    radius: 15,
    credits: 7,
    movement: 'dive-at-player',
    weapons: [{ pattern: 'sting', every: 2.2, delay: 1, muzzle: { x: 0, y: 12 } }],
    drops: 'common',
  },
} as const satisfies Record<string, EnemySpec>;
