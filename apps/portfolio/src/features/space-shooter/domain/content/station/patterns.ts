import type { FirePattern } from '../fire-pattern-spec';

/** The mining station's guns: crates, press slugs, a plasma torch and an electric arc. */
export const STATION_PATTERNS = {
  'crate-drop': { kind: 'drop', projectile: 'crate', telegraph: 0.3 },
  'slug-burst': {
    kind: 'burst',
    projectile: 'slug',
    aim: { kind: 'player' },
    shots: 3,
    interval: 0.2,
    telegraph: 0.5,
  },
  /** A short-lived orange cutting flame at the player. */
  'plasma-torch': {
    kind: 'beam',
    tint: 'torch',
    aim: { kind: 'player' },
    width: 6,
    duration: 0.6,
    sweepDegrees: 0,
    damagePerSecond: 60,
    telegraph: 0.6,
  },
  /** A crackling arc, quick and thin. */
  'arc-strike': {
    kind: 'beam',
    tint: 'arc',
    aim: { kind: 'player' },
    width: 3,
    duration: 0.3,
    sweepDegrees: 0,
    damagePerSecond: 90,
    telegraph: 0.5,
  },
  'torch-sweep': {
    kind: 'beam',
    tint: 'torch',
    aim: { kind: 'down' },
    width: 7,
    duration: 1.4,
    sweepDegrees: 90,
    damagePerSecond: 50,
    telegraph: 0.9,
  },
} as const satisfies Record<string, FirePattern>;
