import type { EnemySpec } from '../enemy-spec';

/** The anomaly's craft. */
export const VOID_ENEMIES = {
  /** Flickers across the field, hardly there while it holds still. */
  phantom: {
    hp: 12,
    radius: 13,
    credits: 8,
    movement: 'zigzag',
    weapons: [{ pattern: 'bolt-void-pair', every: 1.8, delay: 0.8 }],
    drops: 'common',
    hides: true,
  },
  /** Crosses the field sowing gravity wells that drag the ship in. */
  singularity: {
    hp: 22,
    radius: 16,
    credits: 12,
    movement: 'cross-screen',
    weapons: [{ pattern: 'grav-drop', every: 2.6, delay: 1 }],
    drops: 'elite',
  },
  /** Mirrors the player across the field and fires back. */
  echo: {
    hp: 11,
    radius: 12,
    credits: 7,
    movement: 'echo',
    weapons: [{ pattern: 'bolt-void-pair', every: 1.8, delay: 1, muzzle: { x: 0, y: 10 } }],
    drops: 'common',
  },
  /** A void mote, one of a flock spiralling down the window, unarmed. */
  mote: { hp: 2, radius: 8, credits: 1, movement: 'swirl', weapons: [], drops: 'common' },
  /** A wraith: shadows the ship from above and burns a beam of the void at it. */
  wraith: {
    hp: 16,
    radius: 16,
    credits: 9,
    movement: 'shadow',
    weapons: [{ pattern: 'beam-aimed', every: 3.2, delay: 1.6, muzzle: { x: 0, y: 14 } }],
    drops: 'common',
  },
} as const satisfies Record<string, EnemySpec>;
