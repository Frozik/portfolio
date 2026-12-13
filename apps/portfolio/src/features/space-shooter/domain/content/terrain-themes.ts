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
