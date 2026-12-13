import { sectorLevels } from './sector-builder';

/** Sector IX, the fleet: interceptor flights, frigates and cloakers over a flagship's hull; the Twins, the Flagship. */
export const SECTOR_9 = sectorLevels({
  sector: 9,
  theme: 'fleet-hull',
  element: 'laser',
  music: 'sector-9',
  base: { kind: 'mount', mount: 'hull' },
  squads: [
    {
      enemy: 'interceptor',
      count: 3,
      formation: { type: 'wedge', gap: 60 },
      movement: { id: 'dive-at-player' },
    },
    { enemy: 'frigate', count: 1, formation: { type: 'single' } },
    { enemy: 'cloaker', count: 2, formation: { type: 'pair' } },
    { enemy: 'corvette', count: 1, formation: { type: 'single' } },
  ],
  flocks: [
    { enemy: 'fighter', count: 6, formation: { type: 'chain', spacing: 0.25 } },
    { enemy: 'gnat', count: 8, formation: { type: 'chain', spacing: 0.22 } },
  ],
  veterans: [
    { enemy: 'hornet', count: 5, formation: { type: 'chain', spacing: 0.22 } },
    { enemy: 'stalker', count: 2, formation: { type: 'pair' } },
    { enemy: 'salamander', count: 2, formation: { type: 'pair' } },
    { enemy: 'bomber', count: 1, formation: { type: 'single' } },
    { enemy: 'lander', count: 2, formation: { type: 'pair' } },
  ],
  turrets: ['battery', 'flak-laser'],
  veteranTurrets: ['thorn-root', 'laser-dome', 'arc-coil'],
  miniBoss: 'twins',
  boss: 'flagship',
  next: 'S10-L1',
});
