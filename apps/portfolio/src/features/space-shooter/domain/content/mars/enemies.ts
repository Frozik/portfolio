import type { EnemySpec } from '../enemy-spec';

/** Mars's ships. */
export const MARS_ENEMIES = {
  /** Mars: skims low in a wide weave and rakes the player with amber bolts. */
  skimmer: {
    hp: 7,
    radius: 14,
    credits: 4,
    movement: 'skim',
    weapons: [{ pattern: 'bolt-burst-4', every: 2.2, delay: 1, muzzle: { x: 0, y: 12 } }],
    drops: 'common',
  },
  /** Mars: hangs back and launches rockets that home in only briefly. */
  rocketeer: {
    hp: 14,
    radius: 16,
    credits: 7,
    movement: 'drop-hover-leave',
    weapons: [
      {
        pattern: 'rocket-pair-aimed',
        every: 3,
        delay: 1.2,
        muzzle: { x: 0, y: 10 },
        tuning: { homingSeconds: 6 },
      },
    ],
    drops: 'common',
  },
  /** Mars: a dust mite, one of a string that dives at the player unarmed. */
  mite: { hp: 2, radius: 8, credits: 1, movement: 'dive-at-player', weapons: [], drops: 'common' },
  /** Mars: a dust moth, one of a flock snaking down the window, unarmed. */
  'dust-moth': { hp: 2, radius: 9, credits: 1, movement: 'snake', weapons: [], drops: 'common' },
  /** Mars: a dune skiff that swings across the window loosing rail bursts. */
  'dune-skiff': {
    hp: 10,
    radius: 15,
    credits: 6,
    movement: 'arc-sweep',
    weapons: [{ pattern: 'bolt-burst-4', every: 2.4, delay: 1.2, muzzle: { x: 0, y: 12 } }],
    drops: 'common',
  },
} as const satisfies Record<string, EnemySpec>;
