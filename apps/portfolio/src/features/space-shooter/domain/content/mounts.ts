import type { FieldUnits } from '../units';
import type { TerrainThemeId } from './terrain-themes';

export interface MountSpec {
  readonly footprint: FieldUnits;
  readonly themes: readonly TerrainThemeId[];
}

/** The base a turret stands on; it belongs to the terrain, so each is allowed only where it makes sense. */
const MOUNTS_BY_ID = {
  pad: {
    footprint: 24,
    themes: [
      'mining-outpost',
      'asteroid-belt',
      'lunar-plain',
      'dune-desert',
      'mossy-highlands',
      'mars',
      'alien-jungle',
    ],
  },
  bunker: { footprint: 34, themes: ['ice-moon'] },
  pillar: { footprint: 28, themes: ['lava-world'] },
  platform: { footprint: 30, themes: ['nebula'] },
  hull: { footprint: 22, themes: ['fleet-hull'] },
} as const satisfies Record<string, MountSpec>;

export type MountId = keyof typeof MOUNTS_BY_ID;

export const MOUNTS: Readonly<Record<MountId, MountSpec>> = MOUNTS_BY_ID;
