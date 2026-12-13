import { sectorLevels } from './sector-builder';

/** Sector X, the anomaly: phantoms, singularities and echoes among black holes; the Warden, the Devourer. */
export const SECTOR_10 = sectorLevels({
  sector: 10,
  theme: 'void',
  element: 'void',
  music: 'sector-10',
  base: { kind: 'anchored' },
  hazards: [
    { kind: 'asteroid-field', from: 600, to: 5800, density: 2, radius: [9, 24], drift: [10, 30] },
  ],
  squads: [
    { enemy: 'phantom', count: 2, formation: { type: 'pair' } },
    { enemy: 'singularity', count: 1, formation: { type: 'single' } },
    { enemy: 'echo', count: 2, formation: { type: 'line', gap: 160 } },
    { enemy: 'wraith', count: 2, formation: { type: 'pair' } },
  ],
  flocks: [
    { enemy: 'mote', count: 8, formation: { type: 'chain', spacing: 0.22 } },
    { enemy: 'fighter', count: 6, formation: { type: 'chain', spacing: 0.25 } },
  ],
  veterans: [
    {
      enemy: 'interceptor',
      count: 3,
      formation: { type: 'wedge', gap: 60 },
      movement: { id: 'dive-at-player' },
    },
    { enemy: 'frigate', count: 1, formation: { type: 'single' } },
    { enemy: 'cloaker', count: 2, formation: { type: 'pair' } },
    { enemy: 'hornet', count: 5, formation: { type: 'chain', spacing: 0.22 } },
    { enemy: 'sporer', count: 2, formation: { type: 'line', gap: 180 } },
  ],
  turrets: ['graviton', 'prism'],
  veteranTurrets: ['battery', 'flak-laser', 'emp-mortar'],
  miniBoss: 'warden',
  boss: 'devourer',
});
