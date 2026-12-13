import type { TurretSpec } from '../turret-spec';

/** The moon's guns on the ground. */
export const MOON_TURRETS = {
  /** A dome that sweeps a red laser across the field. */
  'laser-dome': {
    hp: 16,
    credits: 10,
    turnRate: 0,
    headRadius: 10,
    weapons: [{ pattern: 'laser-sweep', every: 4.5, delay: 1.8 }],
  },
  /** Lobs EMP charges at the player. */
  'emp-mortar': {
    hp: 14,
    credits: 10,
    turnRate: 60,
    headRadius: 10,
    weapons: [{ pattern: 'emp-lob', every: 4, delay: 1.5 }],
  },
} as const satisfies Record<string, TurretSpec>;
