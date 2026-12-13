import type { FieldUnits } from '../units';
import type { TerrainThemeId } from './terrain-themes';

export interface StructureSpec {
  readonly footprint: FieldUnits;
  readonly themes: readonly TerrainThemeId[];
  /** `undefined` — scenery the player cannot destroy. */
  readonly hp?: number;
  readonly credits: number;
}

const STRUCTURES_BY_ID = {
  drill: { footprint: 30, themes: ['mining-outpost'], hp: 14, credits: 10 },
  tanks: { footprint: 36, themes: ['mining-outpost'], hp: 8, credits: 6 },
  dome: { footprint: 28, themes: ['mining-outpost', 'ice-moon'], hp: 12, credits: 12 },
  pit: { footprint: 32, themes: ['mining-outpost'], credits: 0 },
  bunker: {
    footprint: 28,
    themes: ['mining-outpost', 'ice-moon', 'lava-world'],
    hp: 20,
    credits: 15,
  },
  radar: {
    footprint: 20,
    themes: ['mining-outpost', 'ice-moon', 'fleet-hull'],
    hp: 10,
    credits: 8,
  },
  hangar: { footprint: 40, themes: ['fleet-hull'], hp: 30, credits: 25 },
  vents: { footprint: 30, themes: ['fleet-hull'], credits: 0 },
} as const satisfies Record<string, StructureSpec>;

export type StructureId = keyof typeof STRUCTURES_BY_ID;

export const STRUCTURES: Readonly<Record<StructureId, StructureSpec>> = STRUCTURES_BY_ID;
