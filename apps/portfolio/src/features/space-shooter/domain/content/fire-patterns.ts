import type { FirePattern } from './fire-pattern-spec';
import { FLEET_PATTERNS } from './fleet/patterns';
import { ICE_PATTERNS } from './ice/patterns';
import { JUNGLE_PATTERNS } from './jungle/patterns';
import { LAVA_PATTERNS } from './lava/patterns';
import { MARS_PATTERNS } from './mars/patterns';
import { MOON_PATTERNS } from './moon/patterns';
import { NEBULA_PATTERNS } from './nebula/patterns';
import { STATION_PATTERNS } from './station/patterns';
import { VOID_PATTERNS } from './void/patterns';

const FIRE_PATTERNS_BY_ID = {
  'aimed-single': {
    kind: 'burst',
    projectile: 'orb',
    aim: { kind: 'player' },
    shots: 1,
    interval: 0,
    telegraph: 0.4,
  },
  'aimed-3': {
    kind: 'burst',
    projectile: 'orb',
    aim: { kind: 'player' },
    shots: 3,
    interval: 0.12,
    telegraph: 0.5,
  },
  'needle-3': {
    kind: 'spread',
    projectile: 'needle',
    aim: { kind: 'player' },
    count: 3,
    arcDegrees: 14,
    telegraph: 0.3,
  },
  'fan-5': {
    kind: 'spread',
    projectile: 'orb',
    aim: { kind: 'down' },
    count: 5,
    arcDegrees: 60,
    telegraph: 0.4,
  },
  'fan-7': {
    kind: 'spread',
    projectile: 'orb-small',
    aim: { kind: 'player' },
    count: 7,
    arcDegrees: 80,
    telegraph: 0.4,
  },
  'ring-12': { kind: 'ring', projectile: 'orb', count: 12, phaseStepDegrees: 15, telegraph: 0.5 },
  'ring-16-small': {
    kind: 'ring',
    projectile: 'orb-small',
    count: 16,
    phaseStepDegrees: 11.25,
    telegraph: 0.4,
  },
  'spiral-2': {
    kind: 'spiral',
    projectile: 'orb-small',
    arms: 2,
    stepDegrees: 20,
    shots: 24,
    interval: 0.06,
    telegraph: 0.6,
  },
  'buckshot-9': {
    kind: 'spread',
    projectile: 'orb-small',
    aim: { kind: 'player' },
    count: 9,
    arcDegrees: 50,
    telegraph: 0.25,
  },
  'rocket-aimed': {
    kind: 'burst',
    projectile: 'rocket',
    aim: { kind: 'player' },
    shots: 1,
    interval: 0,
    telegraph: 0.4,
  },
  'shard-aimed': {
    kind: 'burst',
    projectile: 'shard',
    aim: { kind: 'player' },
    shots: 1,
    interval: 0,
    telegraph: 0.4,
  },
  'shard-fan-3': {
    kind: 'spread',
    projectile: 'shard',
    aim: { kind: 'player' },
    count: 3,
    arcDegrees: 40,
    telegraph: 0.45,
  },
  'shard-ring-5': {
    kind: 'ring',
    projectile: 'shard',
    count: 5,
    phaseStepDegrees: 36,
    telegraph: 0.5,
  },
  /**
   * From a left gun: fires straight down, then swings outward; with its mirror the two beams
   * part and never cross, so the lane between the guns stays clear.
   */
  'flank-beam-left': {
    kind: 'beam',
    aim: { kind: 'angle', degrees: -35 },
    width: 8,
    duration: 1.6,
    sweepDegrees: -70,
    damagePerSecond: 35,
    telegraph: 0.9,
  },
  'flank-beam-right': {
    kind: 'beam',
    aim: { kind: 'angle', degrees: 35 },
    width: 8,
    duration: 1.6,
    sweepDegrees: 70,
    damagePerSecond: 35,
    telegraph: 0.9,
  },
  /** The Hunter's lens: a pale blue front aimed at the player, bending the view as it spreads. */
  'pulse-wave': {
    kind: 'wave',
    aim: { kind: 'player' },
    speed: 110,
    width: 8,
    arcDegrees: 60,
    damage: 10,
    reach: 640,
    telegraph: 0.6,
  },
  'clot-burst-3': {
    kind: 'burst',
    projectile: 'clot',
    aim: { kind: 'player' },
    shots: 3,
    interval: 0.14,
    telegraph: 0.35,
  },
  mines: { kind: 'drop', projectile: 'mine', telegraph: 0.3 },
  'plasma-lob': {
    kind: 'burst',
    projectile: 'plasma',
    aim: { kind: 'player' },
    shots: 1,
    interval: 0,
    telegraph: 0.7,
  },
  'rocket-pair': {
    kind: 'burst',
    projectile: 'rocket',
    aim: { kind: 'down' },
    shots: 2,
    interval: 0.25,
    telegraph: 0.5,
  },
  'ion-burst': {
    kind: 'spread',
    projectile: 'ion-orb',
    aim: { kind: 'player' },
    count: 3,
    arcDegrees: 30,
    telegraph: 0.6,
  },
  'beam-aimed': {
    kind: 'beam',
    aim: { kind: 'player' },
    width: 10,
    duration: 0.8,
    sweepDegrees: 0,
    damagePerSecond: 40,
    telegraph: 0.8,
  },
  'beam-sweep': {
    kind: 'beam',
    aim: { kind: 'down' },
    width: 14,
    duration: 1.6,
    sweepDegrees: 70,
    damagePerSecond: 45,
    telegraph: 1,
  },
  ...MARS_PATTERNS,
  ...NEBULA_PATTERNS,
  ...MOON_PATTERNS,
  ...ICE_PATTERNS,
  ...STATION_PATTERNS,
  ...LAVA_PATTERNS,
  ...JUNGLE_PATTERNS,
  ...FLEET_PATTERNS,
  ...VOID_PATTERNS,
} as const satisfies Record<string, FirePattern>;

export type FirePatternId = keyof typeof FIRE_PATTERNS_BY_ID;

export const FIRE_PATTERNS: Readonly<Record<FirePatternId, FirePattern>> = FIRE_PATTERNS_BY_ID;
