import type { FirePattern } from '../fire-pattern-spec';

/** The ice moon's guns: frost pairs, needle fans and bursts, and a wall of frost. */
export const ICE_PATTERNS = {
  'frost-pair': {
    kind: 'burst',
    projectile: 'frost-bolt',
    aim: { kind: 'player' },
    shots: 2,
    interval: 0.15,
    telegraph: 0.4,
  },
  'needle-aimed': {
    kind: 'burst',
    projectile: 'ice-needle',
    aim: { kind: 'player' },
    shots: 1,
    interval: 0,
    telegraph: 0.4,
  },
  'needle-fan-5': {
    kind: 'spread',
    projectile: 'ice-needle',
    aim: { kind: 'player' },
    count: 5,
    arcDegrees: 50,
    telegraph: 0.35,
  },
  'ice-burst': {
    kind: 'ring',
    projectile: 'ice-needle',
    count: 10,
    phaseStepDegrees: 18,
    telegraph: 0.5,
  },
  /** A broad wall of frost bolts down the screen; the gaps between them are the way through. */
  'frost-wall': {
    kind: 'spread',
    projectile: 'frost-bolt',
    aim: { kind: 'down' },
    count: 13,
    arcDegrees: 120,
    telegraph: 0.7,
  },
} as const satisfies Record<string, FirePattern>;
