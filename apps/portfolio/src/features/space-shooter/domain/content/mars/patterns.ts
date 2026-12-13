import type { FirePattern } from '../fire-pattern-spec';

/** Mars's guns: amber bolts, mortar shells, sand rings, aimed rockets and the rail. */
export const MARS_PATTERNS = {
  'bolt-burst-4': {
    kind: 'burst',
    projectile: 'bolt-amber',
    aim: { kind: 'player' },
    shots: 4,
    interval: 0.1,
    telegraph: 0.35,
  },
  mortar: {
    kind: 'burst',
    projectile: 'shell',
    aim: { kind: 'player' },
    shots: 1,
    interval: 0,
    telegraph: 0.6,
  },
  'sand-ring': {
    kind: 'ring',
    projectile: 'grit',
    count: 14,
    phaseStepDegrees: 13,
    telegraph: 0.5,
  },
  'rocket-pair-aimed': {
    kind: 'burst',
    projectile: 'rocket',
    aim: { kind: 'player' },
    shots: 2,
    interval: 0.25,
    telegraph: 0.5,
  },
  /** A rail slug: a warning line, then a hit along it faster than the eye. */
  rail: {
    kind: 'beam',
    aim: { kind: 'player' },
    tint: 'rail',
    width: 4,
    duration: 0.15,
    sweepDegrees: 0,
    damagePerSecond: 160,
    telegraph: 1,
  },
} as const satisfies Record<string, FirePattern>;
