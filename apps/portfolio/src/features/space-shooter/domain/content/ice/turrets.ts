import type { TurretSpec } from '../turret-spec';

/** The ice moon's guns in their bunkers. */
export const ICE_TURRETS = {
  'cryo-cannon': {
    hp: 16,
    credits: 10,
    turnRate: 70,
    headRadius: 10,
    weapons: [{ pattern: 'frost-pair', every: 2.6, delay: 1.2 }],
  },
  shrapnel: {
    hp: 14,
    credits: 10,
    turnRate: 120,
    headRadius: 9,
    weapons: [{ pattern: 'ice-burst', every: 3, delay: 1.4 }],
  },
} as const satisfies Record<string, TurretSpec>;
