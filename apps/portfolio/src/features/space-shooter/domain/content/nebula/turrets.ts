import type { TurretSpec } from '../turret-spec';

/** The nebula's guns on drifting platforms. */
export const NEBULA_TURRETS = {
  /** Throws a slow, heavy ion globe at the player. */
  'ion-emitter': {
    hp: 14,
    credits: 9,
    turnRate: 50,
    headRadius: 10,
    weapons: [{ pattern: 'ion-globe', every: 3, delay: 1.2 }],
  },
  /** Sends a pulse arc at the player. */
  'wave-beacon': {
    hp: 12,
    credits: 9,
    turnRate: 70,
    headRadius: 9,
    weapons: [{ pattern: 'pulse-single', every: 3.4, delay: 1.6 }],
  },
} as const satisfies Record<string, TurretSpec>;
