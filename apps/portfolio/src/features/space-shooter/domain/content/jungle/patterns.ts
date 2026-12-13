import type { FirePattern } from '../fire-pattern-spec';

/** The jungle's guns: stings, thorn fans, spores dropped and lobbed, green bolts, spore storms. */
export const JUNGLE_PATTERNS = {
  sting: {
    kind: 'burst',
    projectile: 'thorn',
    aim: { kind: 'player' },
    shots: 2,
    interval: 0.1,
    telegraph: 0.25,
  },
  'thorn-fan-7': {
    kind: 'spread',
    projectile: 'thorn',
    aim: { kind: 'player' },
    count: 7,
    arcDegrees: 70,
    telegraph: 0.4,
  },
  'spore-cloud': { kind: 'drop', projectile: 'spore', telegraph: 0.3 },
  'spore-lob': {
    kind: 'burst',
    projectile: 'spore',
    aim: { kind: 'player' },
    shots: 1,
    interval: 0,
    telegraph: 0.6,
  },
  'bolt-green-pair': {
    kind: 'burst',
    projectile: 'bolt-green',
    aim: { kind: 'player' },
    shots: 2,
    interval: 0.12,
    telegraph: 0.3,
  },
  'spore-storm': {
    kind: 'ring',
    projectile: 'spore-mote',
    count: 14,
    phaseStepDegrees: 12,
    telegraph: 0.6,
  },
} as const satisfies Record<string, FirePattern>;
