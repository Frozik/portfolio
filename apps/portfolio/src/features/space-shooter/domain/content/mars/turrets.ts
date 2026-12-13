import type { TurretSpec } from '../turret-spec';

/** Mars's guns on the ground. */
export const MARS_TURRETS = {
  /** Mars: lobs shells that burst into grit before they land. */
  mortar: {
    hp: 14,
    credits: 9,
    turnRate: 60,
    headRadius: 10,
    weapons: [{ pattern: 'mortar', every: 3.2, delay: 1.4 }],
  },
  /** Mars: draws a line on the player, then fires a slug along it. */
  rail: {
    hp: 12,
    credits: 9,
    turnRate: 40,
    headRadius: 9,
    weapons: [{ pattern: 'rail', every: 4, delay: 1.6 }],
  },
} as const satisfies Record<string, TurretSpec>;
