import { sectorLevels } from './sector-builder';

/** Sector III, the nebula: jellies, sparks and sowers among the ion clouds; the Hunter, the Mother Jelly. */
export const SECTOR_3 = sectorLevels({
  sector: 3,
  theme: 'nebula',
  element: 'ion',
  music: 'sector-3',
  base: { kind: 'mount', mount: 'platform' },
  squads: [
    { enemy: 'jelly', count: 2, formation: { type: 'line', gap: 180 } },
    { enemy: 'spark', count: 3, formation: { type: 'chain', spacing: 0.35 } },
    { enemy: 'sower', count: 1, formation: { type: 'single' } },
    { enemy: 'manta', count: 1, formation: { type: 'single' } },
  ],
  flocks: [
    { enemy: 'wisp', count: 6, formation: { type: 'chain', spacing: 0.25 } },
    { enemy: 'dust-moth', count: 6, formation: { type: 'chain', spacing: 0.25 } },
  ],
  veterans: [
    { enemy: 'skimmer', count: 3, formation: { type: 'line', gap: 110 } },
    { enemy: 'rocketeer', count: 2, formation: { type: 'pair' } },
    {
      enemy: 'mite',
      count: 5,
      formation: { type: 'chain', spacing: 0.25 },
      movement: { id: 'dive-at-player' },
    },
    { enemy: 'shadow', count: 2, formation: { type: 'pair' } },
  ],
  turrets: ['ion-emitter', 'wave-beacon'],
  veteranTurrets: ['mortar', 'rail', 'flak'],
  miniBoss: 'hunter',
  boss: 'mother-jelly',
  next: 'S4-L1',
});
