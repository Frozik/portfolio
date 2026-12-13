import type { BossSpec } from './boss-definition';

const POD_DISTANCE = 52;
const POD_ANGLES = [0, 60, 120, 180, 240, 300];

function podOffset(degrees: number): { readonly x: number; readonly y: number } {
  const radians = (degrees * Math.PI) / 180;
  return {
    x: Math.round(Math.cos(radians) * POD_DISTANCE),
    y: Math.round(Math.sin(radians) * POD_DISTANCE),
  };
}

const POD_IDS = POD_ANGLES.map(degrees => `pod-${degrees}`);

/**
 * Sector I boss. Phase one: the hive strafes and its pods fire while drone chains pour out.
 * Phase two: the surviving pods tear off and hunt the player in dashes. Phase three: the bare
 * core charges the player itself between spirals.
 */
export const HIVE: BossSpec = {
  tier: 'boss',
  form: 'hive',
  hoard: 300,
  music: 'boss',
  entry: [0.5, -0.25],
  parts: [
    { id: 'core', role: 'core', offset: { x: 0, y: 0 }, radius: 34, hp: 540, credits: 120 },
    ...POD_ANGLES.map((degrees, index) => ({
      id: POD_IDS[index],
      role: 'pod' as const,
      offset: podOffset(degrees),
      radius: 11,
      hp: 30,
      credits: 10,
    })),
  ],
  phases: [
    {
      untilHp: 0.66,
      invulnerableOnStart: 0,
      program: [
        { kind: 'glide', to: [0.5, 0.24], duration: 2.5 },
        { kind: 'strafe', amplitude: 0.28, period: 6, duration: 9 },
        { kind: 'track-player', speed: 60, duration: 4 },
      ],
      weapons: [
        {
          part: 'core',
          weapon: { pattern: 'fan-5', every: 2.2, delay: 1.5, muzzle: { x: 0, y: 30 } },
        },
        ...POD_IDS.map((part, index) => ({
          part,
          weapon: { pattern: 'aimed-single' as const, every: 2.6, delay: 1 + index * 0.4 },
        })),
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'drone',
          count: 5,
          formation: { type: 'chain', spacing: 0.3 },
          movement: { id: 'swoop-left' },
          every: 7,
        },
      ],
    },
    {
      untilHp: 0.33,
      invulnerableOnStart: 1.5,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 1.5 },
        { kind: 'strafe', amplitude: 0.32, period: 4, duration: 8 },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'aimed-3', every: 1.4, delay: 1 } },
        { part: 'core', weapon: { pattern: 'ring-12', every: 3.2, delay: 2 } },
      ],
      actions: [
        {
          kind: 'detach',
          parts: POD_IDS,
          program: [
            { kind: 'hold', duration: 1.2 },
            { kind: 'dash', telegraph: 0.6, acceleration: 520, maxSpeed: 300, duration: 1.4 },
            { kind: 'glide', to: [0.5, 0.15], duration: 1.6 },
          ],
          weapons: [{ pattern: 'aimed-single', every: 2.2, delay: 0.8 }],
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      program: [
        { kind: 'glide', to: [0.5, 0.18], duration: 1.2 },
        { kind: 'dash', telegraph: 0.8, acceleration: 600, maxSpeed: 360, duration: 1.3 },
        { kind: 'glide', to: [0.5, 0.18], duration: 1.4 },
        { kind: 'track-player', speed: 110, duration: 3 },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'spiral-2', every: 3, delay: 1 } },
        { part: 'core', weapon: { pattern: 'needle-3', every: 1.1, delay: 0.6 } },
      ],
      actions: [],
    },
  ],
};
