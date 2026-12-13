import { sectorLevels } from './sector-builder';

/** Sector IV, the moon: landers, EMP bombers and hoppers over grey plains; the Ram, the Citadel. */
export const SECTOR_4 = sectorLevels({
  sector: 4,
  theme: 'lunar-plain',
  element: 'laser',
  music: 'sector-4',
  base: { kind: 'mount', mount: 'pad' },
  squads: [
    { enemy: 'lander', count: 2, formation: { type: 'pair' } },
    { enemy: 'bomber', count: 1, formation: { type: 'single' } },
    {
      enemy: 'hopper',
      count: 3,
      formation: { type: 'line', gap: 120 },
      movement: { id: 'dive-at-player' },
    },
    { enemy: 'lancer', count: 2, formation: { type: 'pair' } },
  ],
  flocks: [
    { enemy: 'probe', count: 6, formation: { type: 'chain', spacing: 0.25 } },
    { enemy: 'wisp', count: 6, formation: { type: 'chain', spacing: 0.25 } },
  ],
  veterans: [
    { enemy: 'jelly', count: 2, formation: { type: 'line', gap: 180 } },
    { enemy: 'spark', count: 3, formation: { type: 'chain', spacing: 0.35 } },
    { enemy: 'skimmer', count: 3, formation: { type: 'line', gap: 110 } },
    { enemy: 'rocketeer', count: 2, formation: { type: 'pair' } },
    { enemy: 'gunner', count: 3, formation: { type: 'wedge', gap: 70 } },
  ],
  turrets: ['laser-dome', 'emp-mortar'],
  veteranTurrets: ['rail', 'ion-emitter', 'missile'],
  miniBoss: 'ram',
  boss: 'citadel',
  next: 'S5-L1',
});
