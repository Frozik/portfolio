import type { TurretSpec } from '../turret-spec';

/** The anomaly's guns, anchored to drifting wreckage. */
export const VOID_TURRETS = {
  graviton: {
    hp: 22,
    credits: 14,
    turnRate: 50,
    headRadius: 11,
    weapons: [{ pattern: 'grav-lob', every: 4.2, delay: 1.6 }],
  },
  /** Splits light into three beams, one after another. */
  prism: {
    hp: 20,
    credits: 14,
    turnRate: 60,
    headRadius: 10,
    weapons: [
      { pattern: 'prism-red', every: 3.6, delay: 1.2 },
      { pattern: 'prism-white', every: 3.6, delay: 1.7 },
      { pattern: 'prism-blue', every: 3.6, delay: 2.2 },
    ],
  },
} as const satisfies Record<string, TurretSpec>;
