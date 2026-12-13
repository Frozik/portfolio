import type { EnemySpec } from '../enemy-spec';

/** The fleet's warships. */
export const FLEET_ENEMIES = {
  /** Attacks in flights, lunging at the player with laser needles. */
  interceptor: {
    hp: 8,
    radius: 12,
    credits: 5,
    movement: 'dive-at-player',
    weapons: [{ pattern: 'needle-burst-3', every: 1.4, delay: 0.5, muzzle: { x: 0, y: 12 } }],
    drops: 'common',
  },
  /** A heavy frigate firing broadsides to both flanks and rockets at the player. */
  frigate: {
    hp: 46,
    radius: 24,
    credits: 20,
    movement: 'slow-descent',
    weapons: [
      { pattern: 'broadside-left', every: 3, delay: 1, muzzle: { x: -16, y: 0 } },
      { pattern: 'broadside-right', every: 3, delay: 1.5, muzzle: { x: 16, y: 0 } },
      {
        pattern: 'rocket-pair-aimed',
        every: 3.6,
        delay: 2,
        muzzle: { x: 0, y: 20 },
        tuning: { homingSeconds: 5 },
      },
    ],
    drops: 'elite',
  },
  /** A stealth striker that fades into the hull plating while it stalks the player. */
  cloaker: {
    hp: 12,
    radius: 13,
    credits: 8,
    movement: 'shadow',
    weapons: [{ pattern: 'needle-burst-3', every: 2, delay: 1.2, muzzle: { x: 0, y: 12 } }],
    drops: 'common',
    hides: true,
  },
  /** A fighter, one of a wing that swings across the window, firing single shots. */
  fighter: {
    hp: 3,
    radius: 10,
    credits: 2,
    movement: 'arc-sweep',
    weapons: [{ pattern: 'aimed-single', every: 3.5, delay: 1.5, muzzle: { x: 0, y: 10 } }],
    drops: 'common',
  },
  /** A corvette: crosses the window firing rocket pairs from its flanks. */
  corvette: {
    hp: 24,
    radius: 22,
    credits: 12,
    movement: 'cross-screen',
    weapons: [
      { pattern: 'rocket-pair', every: 3, delay: 1.2, muzzle: { x: -12, y: 6 } },
      { pattern: 'needle-burst-3', every: 2, delay: 0.8, muzzle: { x: 0, y: 18 } },
    ],
    drops: 'elite',
  },
} as const satisfies Record<string, EnemySpec>;
