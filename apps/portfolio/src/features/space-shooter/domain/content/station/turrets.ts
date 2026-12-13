import type { TurretSpec } from '../turret-spec';

/** The mining station's guns. */
export const STATION_TURRETS = {
  'press-gun': {
    hp: 18,
    credits: 11,
    turnRate: 60,
    headRadius: 11,
    weapons: [{ pattern: 'slug-burst', every: 3, delay: 1.3 }],
  },
  'arc-coil': {
    hp: 14,
    credits: 11,
    turnRate: 90,
    headRadius: 9,
    weapons: [{ pattern: 'arc-strike', every: 2.6, delay: 1.2 }],
  },
} as const satisfies Record<string, TurretSpec>;
