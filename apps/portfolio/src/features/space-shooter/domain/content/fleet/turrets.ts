import type { TurretSpec } from '../turret-spec';

/** The fleet's guns, bolted to a flagship's hull. */
export const FLEET_TURRETS = {
  battery: {
    hp: 22,
    credits: 13,
    turnRate: 60,
    headRadius: 12,
    weapons: [{ pattern: 'battery-salvo', every: 3.2, delay: 1.4 }],
  },
  'flak-laser': {
    hp: 18,
    credits: 13,
    turnRate: 0,
    headRadius: 10,
    weapons: [{ pattern: 'laser-turn', every: 3.6, delay: 1.6 }],
  },
} as const satisfies Record<string, TurretSpec>;
