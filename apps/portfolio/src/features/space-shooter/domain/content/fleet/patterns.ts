import type { FirePattern } from '../fire-pattern-spec';

const BROADSIDE = {
  kind: 'spread',
  projectile: 'battery-shell',
  count: 4,
  arcDegrees: 24,
  telegraph: 0.5,
} as const;

/** The fleet's guns: laser needle bursts, broadsides, battery salvos and a turning laser. */
export const FLEET_PATTERNS = {
  'needle-burst-3': {
    kind: 'burst',
    projectile: 'laser-needle',
    aim: { kind: 'player' },
    shots: 3,
    interval: 0.08,
    telegraph: 0.3,
  },
  'broadside-left': { ...BROADSIDE, aim: { kind: 'angle', degrees: 70 } },
  'broadside-right': { ...BROADSIDE, aim: { kind: 'angle', degrees: -70 } },
  'battery-salvo': {
    kind: 'burst',
    projectile: 'battery-shell',
    aim: { kind: 'player' },
    shots: 5,
    interval: 0.12,
    telegraph: 0.5,
  },
  'laser-turn': {
    kind: 'beam',
    tint: 'red',
    aim: { kind: 'rotating', degreesPerVolley: 50 },
    width: 7,
    duration: 1.4,
    sweepDegrees: 60,
    damagePerSecond: 45,
    telegraph: 0.9,
  },
} as const satisfies Record<string, FirePattern>;
