import { sectorLevels } from './sector-builder';

/** Sector VI, the mining station: haulers, welders and repair drones; the Foreman, the Harvester. */
export const SECTOR_6 = sectorLevels({
  sector: 6,
  theme: 'mining-outpost',
  element: 'plasma',
  music: 'sector-6',
  base: { kind: 'mount', mount: 'pad' },
  squads: [
    { enemy: 'hauler', count: 1, formation: { type: 'single' } },
    {
      enemy: 'welder',
      count: 3,
      formation: { type: 'line', gap: 120 },
      movement: { id: 'close-in' },
    },
    { enemy: 'medic', count: 1, formation: { type: 'single' } },
    { enemy: 'crane', count: 1, formation: { type: 'single' } },
  ],
  flocks: [
    { enemy: 'rivet', count: 7, formation: { type: 'chain', spacing: 0.24 } },
    { enemy: 'snowflake', count: 7, formation: { type: 'chain', spacing: 0.24 } },
  ],
  veterans: [
    { enemy: 'cryo', count: 2, formation: { type: 'pair' } },
    { enemy: 'shardling', count: 2, formation: { type: 'line', gap: 140 } },
    { enemy: 'lander', count: 2, formation: { type: 'pair' } },
    { enemy: 'bomber', count: 1, formation: { type: 'single' } },
    { enemy: 'gunner', count: 3, formation: { type: 'wedge', gap: 70 } },
  ],
  turrets: ['press-gun', 'arc-coil'],
  veteranTurrets: ['cryo-cannon', 'laser-dome', 'missile'],
  miniBoss: 'foreman',
  boss: 'harvester',
  next: 'S7-L1',
});
