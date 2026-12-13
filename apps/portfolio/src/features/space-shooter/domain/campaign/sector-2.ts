import { sectorLevels } from './sector-builder';

/** Sector II, Mars: red dunes, skimmers, rocketeers and mite strings; the Chameleon, the Dust Borer. */
export const SECTOR_2 = sectorLevels({
  sector: 2,
  theme: 'mars',
  element: 'rust',
  music: 'sector-2',
  base: { kind: 'mount', mount: 'pad' },
  squads: [
    { enemy: 'skimmer', count: 3, formation: { type: 'line', gap: 110 } },
    { enemy: 'rocketeer', count: 2, formation: { type: 'pair' } },
    {
      enemy: 'mite',
      count: 5,
      formation: { type: 'chain', spacing: 0.25 },
      movement: { id: 'dive-at-player' },
    },
    { enemy: 'dune-skiff', count: 2, formation: { type: 'pair' } },
  ],
  flocks: [
    { enemy: 'dust-moth', count: 6, formation: { type: 'chain', spacing: 0.25 } },
    { enemy: 'swift', count: 5, formation: { type: 'chain', spacing: 0.28 } },
  ],
  veterans: [
    { enemy: 'gunner', count: 2, formation: { type: 'pair' } },
    { enemy: 'drone', count: 5, formation: { type: 'chain', spacing: 0.3 } },
    { enemy: 'diver', count: 3, formation: { type: 'line', gap: 120 } },
    { enemy: 'fanner', count: 1, formation: { type: 'single' } },
  ],
  turrets: ['mortar', 'rail'],
  veteranTurrets: ['twin', 'missile'],
  miniBoss: 'chameleon',
  boss: 'dust-borer',
  next: 'S3-L1',
});
