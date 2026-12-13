import type { EnemySpec } from '../enemy-spec';

const REPAIR_RADIUS = 90;

/** The mining station's ships. */
export const STATION_ENEMIES = {
  /** A cargo hauler crossing the screen and dropping crates that burst into grit. */
  hauler: {
    hp: 28,
    radius: 20,
    credits: 12,
    movement: 'cross-screen',
    weapons: [{ pattern: 'crate-drop', every: 1.5, delay: 0.7 }],
    drops: 'elite',
  },
  /** Closes in under the player's guns and cuts with a short plasma torch. */
  welder: {
    hp: 9,
    radius: 12,
    credits: 6,
    movement: 'close-in',
    weapons: [{ pattern: 'plasma-torch', every: 2.2, delay: 1, muzzle: { x: 0, y: 10 } }],
    drops: 'common',
  },
  /** Keeps behind the others and mends them. */
  medic: {
    hp: 10,
    radius: 12,
    credits: 8,
    movement: 'weave-descent',
    weapons: [],
    drops: 'common',
    repairs: { radius: REPAIR_RADIUS, perSecond: 6 },
  },
  /** A rivet bot, one of a swarm snaking down the window, unarmed. */
  rivet: { hp: 2, radius: 8, credits: 1, movement: 'snake', weapons: [], drops: 'common' },
  /** A crane: hangs over the field and strikes arcs at the ship. */
  crane: {
    hp: 16,
    radius: 18,
    credits: 8,
    movement: 'drop-hover-leave',
    weapons: [{ pattern: 'arc-strike', every: 2.4, delay: 1.2, muzzle: { x: 0, y: 16 } }],
    drops: 'common',
  },
} as const satisfies Record<string, EnemySpec>;
