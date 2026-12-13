import type { FirePattern } from '../fire-pattern-spec';

const RED_LASER = { kind: 'beam', tint: 'red' } as const;

/** The moon's guns: red lasers short and sweeping, EMP charges dropped and lobbed, red bolts. */
export const MOON_PATTERNS = {
  'laser-short': {
    ...RED_LASER,
    aim: { kind: 'player' },
    width: 5,
    duration: 0.5,
    sweepDegrees: 0,
    damagePerSecond: 50,
    telegraph: 0.8,
  },
  'laser-sweep': {
    ...RED_LASER,
    aim: { kind: 'down' },
    width: 8,
    duration: 1.8,
    sweepDegrees: 40,
    damagePerSecond: 45,
    telegraph: 1,
  },
  /** From a left gun: sweeps from outward to inward; with its mirror it closes a red cross. */
  'cross-laser-left': {
    ...RED_LASER,
    aim: { kind: 'down' },
    width: 8,
    duration: 1.6,
    sweepDegrees: -70,
    damagePerSecond: 45,
    telegraph: 0.9,
  },
  'cross-laser-right': {
    ...RED_LASER,
    aim: { kind: 'down' },
    width: 8,
    duration: 1.6,
    sweepDegrees: 70,
    damagePerSecond: 45,
    telegraph: 0.9,
  },
  'emp-drop': { kind: 'drop', projectile: 'emp-bomb', telegraph: 0.3 },
  'emp-lob': {
    kind: 'burst',
    projectile: 'emp-bomb',
    aim: { kind: 'player' },
    shots: 1,
    interval: 0,
    telegraph: 0.7,
  },
  'bolt-red-spread': {
    kind: 'spread',
    projectile: 'bolt-red',
    aim: { kind: 'player' },
    count: 3,
    arcDegrees: 30,
    telegraph: 0.3,
  },
} as const satisfies Record<string, FirePattern>;
