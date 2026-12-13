import { sectorLevels } from './sector-builder';

/** Sector VIII, the alien jungle: hornet swarms, sporers and hiding stalkers; the Root Hive, the Forest Mother. */
export const SECTOR_8 = sectorLevels({
  sector: 8,
  theme: 'alien-jungle',
  element: 'acid',
  music: 'sector-8',
  base: { kind: 'mount', mount: 'pad' },
  squads: [
    { enemy: 'hornet', count: 5, formation: { type: 'chain', spacing: 0.22 } },
    { enemy: 'sporer', count: 2, formation: { type: 'line', gap: 180 } },
    { enemy: 'stalker', count: 2, formation: { type: 'pair' } },
    { enemy: 'mantis', count: 2, formation: { type: 'line', gap: 140 } },
  ],
  flocks: [
    { enemy: 'gnat', count: 8, formation: { type: 'chain', spacing: 0.22 } },
    { enemy: 'cinder', count: 7, formation: { type: 'chain', spacing: 0.24 } },
  ],
  veterans: [
    { enemy: 'salamander', count: 2, formation: { type: 'pair' } },
    { enemy: 'magma-crab', count: 1, formation: { type: 'single' } },
    { enemy: 'ash-mote', count: 6, formation: { type: 'chain', spacing: 0.22 } },
    {
      enemy: 'welder',
      count: 3,
      formation: { type: 'line', gap: 120 },
      movement: { id: 'close-in' },
    },
    { enemy: 'medic', count: 1, formation: { type: 'single' } },
  ],
  turrets: ['spore-pod', 'thorn-root'],
  veteranTurrets: ['flamethrower', 'press-gun', 'cryo-cannon'],
  miniBoss: 'root-hive',
  boss: 'forest-mother',
  next: 'S9-L1',
});
