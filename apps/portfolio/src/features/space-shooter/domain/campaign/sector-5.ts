import { sectorLevels } from './sector-builder';

/** Sector V, the ice moon: shardlings, cryo drones and frost guards; the Iceberg, the Icebreaker. */
export const SECTOR_5 = sectorLevels({
  sector: 5,
  theme: 'ice-moon',
  element: 'frost',
  music: 'sector-5',
  base: { kind: 'mount', mount: 'bunker' },
  squads: [
    { enemy: 'shardling', count: 2, formation: { type: 'line', gap: 140 } },
    { enemy: 'cryo', count: 2, formation: { type: 'pair' } },
    { enemy: 'frost-guard', count: 1, formation: { type: 'single' } },
    { enemy: 'frost-lancer', count: 2, formation: { type: 'pair' } },
  ],
  flocks: [
    { enemy: 'snowflake', count: 7, formation: { type: 'chain', spacing: 0.24 } },
    { enemy: 'probe', count: 6, formation: { type: 'chain', spacing: 0.25 } },
  ],
  veterans: [
    { enemy: 'lander', count: 2, formation: { type: 'pair' } },
    {
      enemy: 'hopper',
      count: 3,
      formation: { type: 'line', gap: 120 },
      movement: { id: 'dive-at-player' },
    },
    { enemy: 'jelly', count: 2, formation: { type: 'line', gap: 180 } },
    { enemy: 'skimmer', count: 3, formation: { type: 'line', gap: 110 } },
    { enemy: 'spark', count: 3, formation: { type: 'chain', spacing: 0.35 } },
  ],
  turrets: ['cryo-cannon', 'shrapnel'],
  veteranTurrets: ['laser-dome', 'emp-mortar', 'mortar'],
  miniBoss: 'iceberg',
  boss: 'icebreaker',
  next: 'S6-L1',
});
