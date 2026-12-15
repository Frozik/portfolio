import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const CITADEL_SCALE = 1.3;
const WALL = { role: 'hull', radius: 18, hp: 1, credits: 0 } as const;
const PLATE = { role: 'armor', radius: 11, hp: 90, credits: 12, shedIn: 2 } as const;
const TOWER = { role: 'gun', radius: 9, hp: 150, credits: 18, deploysIn: 1 } as const;

/**
 * The moon's sector boss, a fortress that flies. Phase one: behind its walls and front plates it
 * paces the top under its shield, fans red bolts and lands landers. Phase two: two laser towers
 * and two EMP mortars rise from its roof; bombers come in. Phase three: the plates fall, the towers
 * close red lasers into a cross and the citadel itself charges the player.
 */
export const CITADEL: BossSpec = {
  tier: 'boss',
  form: 'citadel',
  hoard: 500,
  music: 'boss',
  entry: [0.5, -0.25],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: -8 },
      radius: 24,
      hp: BOSS_HEALTH.boss,
      credits: 170,
    },
    { id: 'wall-left', ...WALL, offset: { x: -32, y: -4 } },
    { id: 'wall-right', ...WALL, offset: { x: 32, y: -4 } },
    { id: 'plate-1', ...PLATE, offset: { x: 0, y: 26 } },
    { id: 'plate-2', ...PLATE, offset: { x: -18, y: 20 } },
    { id: 'plate-3', ...PLATE, offset: { x: 18, y: 20 } },
    { id: 'tower-left', ...TOWER, offset: { x: -22, y: -30 } },
    { id: 'tower-right', ...TOWER, offset: { x: 22, y: -30 } },
    { id: 'empgun-left', ...TOWER, offset: { x: -40, y: -20 } },
    { id: 'empgun-right', ...TOWER, offset: { x: 40, y: -20 } },
  ],
  phases: [
    {
      untilHp: 0.7,
      invulnerableOnStart: 0,
      scale: CITADEL_SCALE,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.18], duration: 2.2, shielded: true },
        { kind: 'strafe', amplitude: 0.2, period: 8, duration: 8 },
        { kind: 'hold', duration: 2, shielded: true },
      ],
      weapons: [
        {
          part: 'core',
          weapon: { pattern: 'bolt-red-spread', every: 1.8, delay: 1, muzzle: { x: 0, y: 30 } },
        },
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'lander',
          count: 2,
          formation: { type: 'line', gap: 200 },
          movement: { id: 'drop-hover-leave' },
          every: 12,
        },
      ],
    },
    {
      untilHp: 0.35,
      invulnerableOnStart: 1.5,
      scale: CITADEL_SCALE,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.18], duration: 1.5, shielded: true },
        { kind: 'strafe', amplitude: 0.15, period: 9, duration: 9 },
      ],
      weapons: [
        { part: 'tower-left', weapon: { pattern: 'laser-sweep', every: 4.5, delay: 2 } },
        { part: 'tower-right', weapon: { pattern: 'laser-sweep', every: 4.5, delay: 4.2 } },
        { part: 'empgun-left', weapon: { pattern: 'emp-lob', every: 3.6, delay: 1.2 } },
        { part: 'empgun-right', weapon: { pattern: 'emp-lob', every: 3.6, delay: 3 } },
        {
          part: 'core',
          weapon: { pattern: 'bolt-red-spread', every: 2.4, delay: 1.5, muzzle: { x: 0, y: 30 } },
        },
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'bomber',
          count: 1,
          formation: { type: 'single' },
          movement: { id: 'cross-screen' },
          every: 14,
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: CITADEL_SCALE,
      program: [
        { kind: 'track-player', speed: 70, duration: 3 },
        { kind: 'dash', telegraph: 0.8, acceleration: 520, maxSpeed: 340, duration: 1.1 },
        { kind: 'hold', duration: 1.2 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.4, shielded: true },
      ],
      weapons: [
        { part: 'tower-left', weapon: { pattern: 'cross-laser-left', every: 5, delay: 2 } },
        { part: 'tower-right', weapon: { pattern: 'cross-laser-right', every: 5, delay: 2 } },
        { part: 'empgun-left', weapon: { pattern: 'emp-lob', every: 3, delay: 1 } },
        {
          part: 'core',
          weapon: { pattern: 'bolt-red-spread', every: 1.4, delay: 0.8, muzzle: { x: 0, y: 30 } },
        },
      ],
      actions: [],
    },
  ],
};
