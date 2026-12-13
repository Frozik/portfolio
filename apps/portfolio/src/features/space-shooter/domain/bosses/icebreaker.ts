import { BOSS_SHIELD, type BossSpec } from './boss-definition';

const GENERATOR = {
  role: 'pod',
  radius: 9,
  hp: 170,
  credits: 15,
  respawnAfter: 12,
  shedIn: 2,
} as const;
const CANNON = { role: 'gun', radius: 9, hp: 150, credits: 15 } as const;

/**
 * The ice moon's sector boss. Its core sits behind a shield held up by two generators, and a
 * generator shot down is rebuilt twelve seconds later — both must fall in time to reach the core.
 * Phase one: walls of frost with gaps to slip through. Phase two: frost guards escort it and its
 * cannons fan needles. Phase three: the generators burn out and it rams in a rage.
 */
export const ICEBREAKER: BossSpec = {
  tier: 'boss',
  form: 'icebreaker',
  hoard: 550,
  music: 'boss',
  entry: [0.5, -0.25],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: -6 },
      radius: 22,
      hp: 3800,
      credits: 180,
      shieldedBy: ['generator-left', 'generator-right'],
    },
    { id: 'generator-left', ...GENERATOR, offset: { x: -24, y: -30 } },
    { id: 'generator-right', ...GENERATOR, offset: { x: 24, y: -30 } },
    { id: 'cannon-left', ...CANNON, offset: { x: -30, y: 6 } },
    { id: 'cannon-right', ...CANNON, offset: { x: 30, y: 6 } },
  ],
  phases: [
    {
      untilHp: 0.66,
      invulnerableOnStart: 0,
      scale: 1.35,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.18], duration: 2.2, shielded: true },
        { kind: 'strafe', amplitude: 0.2, period: 8, duration: 8 },
      ],
      weapons: [
        { part: 'cannon-left', weapon: { pattern: 'frost-pair', every: 2.2, delay: 1 } },
        { part: 'cannon-right', weapon: { pattern: 'frost-pair', every: 2.2, delay: 2.1 } },
        { part: 'core', weapon: { pattern: 'frost-wall', every: 3.6, delay: 2.5 } },
      ],
      actions: [],
    },
    {
      untilHp: 0.33,
      invulnerableOnStart: 1.5,
      scale: 1.35,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.18], duration: 1.5, shielded: true },
        { kind: 'strafe', amplitude: 0.18, period: 9, duration: 9 },
      ],
      weapons: [
        { part: 'cannon-left', weapon: { pattern: 'needle-fan-5', every: 2.4, delay: 1 } },
        { part: 'cannon-right', weapon: { pattern: 'needle-fan-5', every: 2.4, delay: 2.2 } },
        { part: 'core', weapon: { pattern: 'frost-wall', every: 3, delay: 2 } },
        { part: 'core', weapon: { pattern: 'ice-burst', every: 4, delay: 3 } },
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'frost-guard',
          count: 1,
          formation: { type: 'single' },
          movement: { id: 'slow-descent' },
          every: 10,
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: 1.45,
      program: [
        { kind: 'track-player', speed: 70, duration: 3 },
        { kind: 'dash', telegraph: 0.8, acceleration: 520, maxSpeed: 340, duration: 1.1 },
        { kind: 'hold', duration: 1.2 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.4, shielded: true },
      ],
      weapons: [
        { part: 'cannon-left', weapon: { pattern: 'frost-pair', every: 1.6, delay: 0.8 } },
        { part: 'cannon-right', weapon: { pattern: 'frost-pair', every: 1.6, delay: 1.6 } },
        { part: 'core', weapon: { pattern: 'ice-burst', every: 2, delay: 1 } },
        { part: 'core', weapon: { pattern: 'frost-wall', every: 2.6, delay: 2 } },
      ],
      actions: [],
    },
  ],
};
