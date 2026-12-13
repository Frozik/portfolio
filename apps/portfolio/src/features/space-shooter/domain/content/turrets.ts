import { FLEET_TURRETS } from './fleet/turrets';
import { ICE_TURRETS } from './ice/turrets';
import { JUNGLE_TURRETS } from './jungle/turrets';
import { LAVA_TURRETS } from './lava/turrets';
import { MARS_TURRETS } from './mars/turrets';
import { MOON_TURRETS } from './moon/turrets';
import { NEBULA_TURRETS } from './nebula/turrets';
import { STATION_TURRETS } from './station/turrets';
import type { TurretSpec } from './turret-spec';
import { VOID_TURRETS } from './void/turrets';

const TURRETS_BY_ID = {
  light: {
    hp: 6,
    credits: 4,
    turnRate: 120,
    headRadius: 8,
    weapons: [{ pattern: 'aimed-single', every: 1.4, delay: 0.8 }],
  },
  twin: {
    hp: 10,
    credits: 6,
    turnRate: 100,
    headRadius: 9,
    weapons: [{ pattern: 'aimed-3', every: 1.8, delay: 1 }],
  },
  laser: {
    hp: 12,
    credits: 8,
    turnRate: 45,
    headRadius: 8,
    weapons: [{ pattern: 'beam-aimed', every: 3.5, delay: 1.5 }],
  },
  missile: {
    hp: 12,
    credits: 8,
    turnRate: 80,
    headRadius: 11,
    weapons: [{ pattern: 'rocket-pair', every: 3, delay: 1.2 }],
  },
  flak: {
    hp: 9,
    credits: 6,
    turnRate: 180,
    headRadius: 7,
    weapons: [{ pattern: 'ring-16-small', every: 2.6, delay: 1 }],
  },
  heavy: {
    hp: 24,
    credits: 14,
    turnRate: 50,
    headRadius: 11,
    weapons: [
      { pattern: 'plasma-lob', every: 3, delay: 1.4 },
      { pattern: 'needle-3', every: 1.5, delay: 2 },
    ],
  },
  ...MARS_TURRETS,
  ...NEBULA_TURRETS,
  ...MOON_TURRETS,
  ...ICE_TURRETS,
  ...STATION_TURRETS,
  ...LAVA_TURRETS,
  ...JUNGLE_TURRETS,
  ...FLEET_TURRETS,
  ...VOID_TURRETS,
} as const satisfies Record<string, TurretSpec>;

export type TurretId = keyof typeof TURRETS_BY_ID;

export const TURRETS: Readonly<Record<TurretId, TurretSpec>> = TURRETS_BY_ID;
