import type { TurretSpec } from '../turret-spec';

/** The lava world's guns on their pillars. */
export const LAVA_TURRETS = {
  geyser: {
    hp: 18,
    credits: 12,
    turnRate: 0,
    headRadius: 11,
    weapons: [{ pattern: 'ember-ring', every: 3.4, delay: 1.5 }],
  },
  flamethrower: {
    hp: 16,
    credits: 12,
    turnRate: 70,
    headRadius: 10,
    weapons: [{ pattern: 'flame-sweep', every: 3.2, delay: 1.4 }],
  },
} as const satisfies Record<string, TurretSpec>;
