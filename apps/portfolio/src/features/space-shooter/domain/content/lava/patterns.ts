import type { FirePattern } from '../fire-pattern-spec';

/** The lava world's guns: lobbed fireballs, ember sprays and rings, plasma fans and flame. */
export const LAVA_PATTERNS = {
  'fire-lob': {
    kind: 'burst',
    projectile: 'fireball',
    aim: { kind: 'player' },
    shots: 1,
    interval: 0,
    telegraph: 0.5,
  },
  'ember-spray': {
    kind: 'spread',
    projectile: 'ember',
    aim: { kind: 'player' },
    count: 3,
    arcDegrees: 24,
    telegraph: 0.25,
  },
  'ember-ring': {
    kind: 'ring',
    projectile: 'ember',
    count: 12,
    phaseStepDegrees: 15,
    telegraph: 0.8,
  },
  'plasma-fan': {
    kind: 'spread',
    projectile: 'plasma',
    aim: { kind: 'down' },
    count: 5,
    arcDegrees: 70,
    telegraph: 0.5,
  },
  'flame-sweep': {
    kind: 'beam',
    tint: 'torch',
    aim: { kind: 'player' },
    width: 9,
    duration: 1,
    sweepDegrees: 40,
    damagePerSecond: 40,
    telegraph: 0.7,
  },
  'fire-spiral': {
    kind: 'spiral',
    projectile: 'ember',
    arms: 4,
    stepDegrees: 13,
    shots: 32,
    interval: 0.05,
    telegraph: 0.6,
  },
} as const satisfies Record<string, FirePattern>;
