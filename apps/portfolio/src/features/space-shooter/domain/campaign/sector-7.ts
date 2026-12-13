import { sectorLevels } from './sector-builder';

/** Sector VII, the lava world: salamanders, ash swarms and magma crabs; the Golem, the Volcano. */
export const SECTOR_7 = sectorLevels({
  sector: 7,
  theme: 'lava-world',
  element: 'fire',
  music: 'sector-7',
  base: { kind: 'mount', mount: 'pillar' },
  squads: [
    { enemy: 'salamander', count: 2, formation: { type: 'pair' } },
    { enemy: 'ash-mote', count: 6, formation: { type: 'chain', spacing: 0.22 } },
    { enemy: 'magma-crab', count: 1, formation: { type: 'single' } },
    { enemy: 'scorcher', count: 1, formation: { type: 'single' } },
  ],
  flocks: [
    { enemy: 'cinder', count: 7, formation: { type: 'chain', spacing: 0.24 } },
    { enemy: 'rivet', count: 7, formation: { type: 'chain', spacing: 0.24 } },
  ],
  veterans: [
    { enemy: 'hauler', count: 1, formation: { type: 'single' } },
    {
      enemy: 'welder',
      count: 3,
      formation: { type: 'line', gap: 120 },
      movement: { id: 'close-in' },
    },
    { enemy: 'cryo', count: 2, formation: { type: 'pair' } },
    { enemy: 'frost-guard', count: 1, formation: { type: 'single' } },
    { enemy: 'bomber', count: 1, formation: { type: 'single' } },
  ],
  turrets: ['geyser', 'flamethrower'],
  veteranTurrets: ['press-gun', 'arc-coil', 'shrapnel'],
  miniBoss: 'golem',
  boss: 'volcano',
  next: 'S8-L1',
});
