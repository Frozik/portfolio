import type { FirePattern } from '../fire-pattern-spec';

const PRISM = {
  kind: 'beam',
  aim: { kind: 'player' },
  width: 4,
  duration: 0.5,
  sweepDegrees: 0,
  damagePerSecond: 50,
  telegraph: 0.7,
} as const;

/** The anomaly's guns: violet bolt pairs, gravity wells and prism beams of three colours. */
export const VOID_PATTERNS = {
  'bolt-void-pair': {
    kind: 'burst',
    projectile: 'bolt-void',
    aim: { kind: 'player' },
    shots: 2,
    interval: 0.12,
    telegraph: 0.3,
  },
  'grav-drop': { kind: 'drop', projectile: 'grav-mine', telegraph: 0.4 },
  'grav-lob': {
    kind: 'burst',
    projectile: 'grav-mine',
    aim: { kind: 'player' },
    shots: 1,
    interval: 0,
    telegraph: 0.7,
  },
  'prism-red': { ...PRISM, tint: 'red' },
  'prism-white': { ...PRISM, tint: 'rail' },
  'prism-blue': { ...PRISM, tint: 'arc' },
} as const satisfies Record<string, FirePattern>;
