import type { FirePattern } from '../fire-pattern-spec';

/** The nebula's guns: blue bolt pairs, single and double pulse arcs, ion seeds and spirals. */
export const NEBULA_PATTERNS = {
  'bolt-blue-pair': {
    kind: 'burst',
    projectile: 'bolt-blue',
    aim: { kind: 'player' },
    shots: 2,
    interval: 0.12,
    telegraph: 0.3,
  },
  /** A single, weaker arc than the Hunter's. */
  'pulse-single': {
    kind: 'wave',
    aim: { kind: 'player' },
    speed: 90,
    width: 7,
    arcDegrees: 50,
    damage: 7,
    reach: 520,
    telegraph: 0.5,
  },
  /** A heavier front than the single pulse; the bosses fire it in pairs. */
  'pulse-heavy': {
    kind: 'wave',
    aim: { kind: 'player' },
    speed: 100,
    width: 8,
    arcDegrees: 60,
    damage: 9,
    reach: 600,
    telegraph: 0.5,
  },
  'ion-seed': { kind: 'drop', projectile: 'ion-seed', telegraph: 0.3 },
  'ion-globe': {
    kind: 'burst',
    projectile: 'ion-orb',
    aim: { kind: 'player' },
    shots: 1,
    interval: 0,
    telegraph: 0.6,
  },
  'ion-spiral': {
    kind: 'spiral',
    projectile: 'ion-spark',
    arms: 3,
    stepDegrees: 17,
    shots: 30,
    interval: 0.05,
    telegraph: 0.6,
  },
} as const satisfies Record<string, FirePattern>;
