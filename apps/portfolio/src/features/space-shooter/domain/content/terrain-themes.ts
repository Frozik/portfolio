const TERRAIN_THEMES = [
  'asteroid-belt',
  'mining-outpost',
  'nebula',
  'ice-moon',
  'fleet-hull',
  'lava-world',
  'lunar-plain',
  'dune-desert',
  'mossy-highlands',
  'mars',
  'alien-jungle',
  'void',
] as const;

export type TerrainThemeId = (typeof TERRAIN_THEMES)[number];

/** Grounds of loose sand, where worms can live under the surface. */
export const SANDY_THEMES: readonly TerrainThemeId[] = ['mars', 'dune-desert'];
