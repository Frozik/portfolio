import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const BATTERY = { role: 'gun', radius: 10, hp: 220, credits: 20, deploysIn: 1 } as const;
const PLATE = { role: 'armor', radius: 12, hp: 140, credits: 12, shedIn: 2 } as const;

/**
 * The fleet's flagship, the largest boss yet. Phase one: under its shield it fills the top of the
 * screen, needling and lobbing EMP charges while its hangar launches interceptors. Phase two: four
 * batteries rise along its deck and a turning laser sweeps from its bridge. Phase three: its
 * armour falls away, red lasers close into a cross and it charges.
 */
export const FLAGSHIP: BossSpec = {
  tier: 'boss',
  form: 'flagship',
  hoard: 800,
  music: 'boss',
  entry: [0.5, -0.3],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: -4 },
      radius: 30,
      hp: BOSS_HEALTH.boss,
      credits: 240,
    },
    { id: 'battery-1', ...BATTERY, offset: { x: -20, y: -26 } },
    { id: 'battery-2', ...BATTERY, offset: { x: 20, y: -26 } },
    { id: 'battery-3', ...BATTERY, offset: { x: -22, y: 12 } },
    { id: 'battery-4', ...BATTERY, offset: { x: 22, y: 12 } },
    { id: 'plate-1', ...PLATE, offset: { x: 0, y: 36 } },
    { id: 'plate-2', ...PLATE, offset: { x: -14, y: 28 } },
    { id: 'plate-3', ...PLATE, offset: { x: 14, y: 28 } },
  ],
  phases: [
    {
      untilHp: 0.66,
      invulnerableOnStart: 0,
      scale: 1.6,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 3, shielded: true },
        { kind: 'strafe', amplitude: 0.12, period: 10, duration: 10 },
      ],
      weapons: [
        {
          part: 'core',
          weapon: { pattern: 'needle-burst-3', every: 1.4, delay: 1, muzzle: { x: 0, y: 40 } },
        },
        { part: 'core', weapon: { pattern: 'emp-lob', every: 4, delay: 2.5 } },
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'interceptor',
          count: 3,
          formation: { type: 'wedge', gap: 60 },
          movement: { id: 'dive-at-player' },
          every: 8,
        },
      ],
    },
    {
      untilHp: 0.33,
      invulnerableOnStart: 1.5,
      scale: 1.6,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 1.6, shielded: true },
        { kind: 'strafe', amplitude: 0.1, period: 10, duration: 10 },
      ],
      weapons: [
        { part: 'battery-1', weapon: { pattern: 'battery-salvo', every: 3.4, delay: 1 } },
        { part: 'battery-2', weapon: { pattern: 'battery-salvo', every: 3.4, delay: 1.8 } },
        { part: 'battery-3', weapon: { pattern: 'battery-salvo', every: 3.4, delay: 2.6 } },
        { part: 'battery-4', weapon: { pattern: 'battery-salvo', every: 3.4, delay: 3.4 } },
        { part: 'core', weapon: { pattern: 'laser-turn', every: 4, delay: 2 } },
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'cloaker',
          count: 2,
          formation: { type: 'pair' },
          movement: { id: 'shadow' },
          every: 12,
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: 1.6,
      program: [
        { kind: 'track-player', speed: 55, duration: 3.5 },
        { kind: 'dash', telegraph: 0.9, acceleration: 420, maxSpeed: 280, duration: 1.2 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.6, shielded: true },
      ],
      weapons: [
        { part: 'battery-1', weapon: { pattern: 'cross-laser-left', every: 5, delay: 2 } },
        { part: 'battery-2', weapon: { pattern: 'cross-laser-right', every: 5, delay: 2 } },
        { part: 'battery-3', weapon: { pattern: 'battery-salvo', every: 2.6, delay: 1 } },
        { part: 'battery-4', weapon: { pattern: 'battery-salvo', every: 2.6, delay: 2.3 } },
        { part: 'core', weapon: { pattern: 'emp-lob', every: 3, delay: 1.5 } },
      ],
      actions: [],
    },
  ],
};
