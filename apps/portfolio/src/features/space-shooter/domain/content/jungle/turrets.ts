import type { TurretSpec } from '../turret-spec';

/** The jungle's rooted guns. */
export const JUNGLE_TURRETS = {
  'spore-pod': {
    hp: 18,
    credits: 12,
    turnRate: 50,
    headRadius: 11,
    weapons: [{ pattern: 'spore-lob', every: 3.4, delay: 1.5 }],
  },
  'thorn-root': {
    hp: 16,
    credits: 12,
    turnRate: 70,
    headRadius: 10,
    weapons: [{ pattern: 'thorn-fan-7', every: 3, delay: 1.3 }],
  },
} as const satisfies Record<string, TurretSpec>;
