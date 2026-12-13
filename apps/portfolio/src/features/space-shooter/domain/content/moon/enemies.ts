import type { EnemySpec } from '../enemy-spec';

/** The moon's ships. */
export const MOON_ENEMIES = {
  /** Comes down, hangs still and burns a short red laser at the player. */
  lander: {
    hp: 14,
    radius: 16,
    credits: 7,
    movement: 'drop-hover-leave',
    weapons: [{ pattern: 'laser-short', every: 2.6, delay: 1, muzzle: { x: 0, y: 14 } }],
    drops: 'common',
  },
  /** Crosses the screen dropping EMP charges. */
  bomber: {
    hp: 18,
    radius: 18,
    credits: 9,
    movement: 'cross-screen',
    weapons: [{ pattern: 'emp-drop', every: 1.6, delay: 0.8 }],
    drops: 'elite',
  },
  /** Lunges at the player and fans red bolts. */
  hopper: {
    hp: 9,
    radius: 12,
    credits: 5,
    movement: 'dive-at-player',
    weapons: [{ pattern: 'bolt-red-spread', every: 1.4, delay: 0.5, muzzle: { x: 0, y: 10 } }],
    drops: 'common',
  },
  /** The moon: a survey probe, one of a flock that swings across the window, unarmed. */
  probe: { hp: 2, radius: 9, credits: 1, movement: 'arc-sweep', weapons: [], drops: 'common' },
  /** The moon: a lancer that loops in front of the ship and flashes a short laser. */
  lancer: {
    hp: 10,
    radius: 14,
    credits: 6,
    movement: 'flank-loop',
    weapons: [{ pattern: 'laser-short', every: 2.6, delay: 1.4, muzzle: { x: 0, y: 14 } }],
    drops: 'common',
  },
} as const satisfies Record<string, EnemySpec>;
