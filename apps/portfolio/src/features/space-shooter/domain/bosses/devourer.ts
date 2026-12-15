import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const CLAW_ANGLES = [45, 135, 225, 315] as const;
const CLAW_IDS = CLAW_ANGLES.map(degrees => `claw-${degrees}`);
const clawOffset = (degrees: number) => ({
  x: Math.round(Math.cos((degrees * Math.PI) / 180) * 38),
  y: Math.round(Math.sin((degrees * Math.PI) / 180) * 38),
});
const EMITTER = { role: 'gun', radius: 9, hp: 260, credits: 22, deploysIn: 1 } as const;

/**
 * The last boss, the thing at the heart of the anomaly, dragging everything in. Phase one: behind
 * four claws it pulses double arcs and calls the fleet's interceptors and the jungle's hornets.
 * Phase two: its claws tear loose to hunt, emitters rise and close red lasers into a cross, and it
 * lobs EMP charges and gravity wells while jellies drift in. Phase three: its mouth tears open —
 * larger, pulling harder — spinning ion spirals between its arcs and charging the player.
 */
export const DEVOURER: BossSpec = {
  tier: 'boss',
  form: 'devourer',
  hoard: 1000,
  music: 'boss',
  entry: [0.5, -0.3],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: 0 },
      radius: 30,
      hp: BOSS_HEALTH.boss,
      credits: 300,
      shieldedBy: CLAW_IDS,
    },
    ...CLAW_ANGLES.map((degrees, index) => ({
      id: CLAW_IDS[index],
      role: 'pod' as const,
      offset: clawOffset(degrees),
      radius: 10,
      hp: 260,
      credits: 20,
    })),
    { id: 'emitter-left', ...EMITTER, offset: { x: -26, y: -30 } },
    { id: 'emitter-right', ...EMITTER, offset: { x: 26, y: -30 } },
  ],
  phases: [
    {
      untilHp: 0.66,
      invulnerableOnStart: 0,
      scale: 1.4,
      shield: BOSS_SHIELD,
      pull: 30,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 3, shielded: true },
        { kind: 'strafe', amplitude: 0.15, period: 10, duration: 10 },
      ],
      weapons: [
        {
          part: 'core',
          weapon: {
            pattern: 'pulse-heavy',
            every: 2.8,
            delay: 1.5,
            salvo: { count: 2, interval: 0.24 },
          },
        },
        ...CLAW_IDS.map((part, index) => ({
          part,
          weapon: { pattern: 'bolt-void-pair' as const, every: 2.4, delay: 1 + index * 0.5 },
        })),
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'interceptor',
          count: 3,
          formation: { type: 'wedge', gap: 60 },
          movement: { id: 'dive-at-player' },
          every: 9,
        },
        {
          kind: 'spawn',
          enemy: 'hornet',
          count: 5,
          formation: { type: 'chain', spacing: 0.22 },
          movement: { id: 'swoop-left' },
          every: 13,
        },
      ],
    },
    {
      untilHp: 0.33,
      invulnerableOnStart: 1.5,
      scale: 1.6,
      shield: BOSS_SHIELD,
      pull: 45,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 1.6, shielded: true },
        { kind: 'strafe', amplitude: 0.12, period: 10, duration: 10 },
      ],
      weapons: [
        { part: 'emitter-left', weapon: { pattern: 'cross-laser-left', every: 5, delay: 2 } },
        { part: 'emitter-right', weapon: { pattern: 'cross-laser-right', every: 5, delay: 2 } },
        { part: 'core', weapon: { pattern: 'emp-lob', every: 3.6, delay: 1 } },
        { part: 'core', weapon: { pattern: 'grav-drop', every: 4, delay: 3 } },
      ],
      actions: [
        {
          kind: 'detach',
          parts: CLAW_IDS,
          program: [
            { kind: 'track-player', speed: 75, duration: 2.5 },
            { kind: 'dash', telegraph: 0.6, acceleration: 520, maxSpeed: 330, duration: 1 },
          ],
          weapons: [{ pattern: 'bolt-void-pair', every: 1.6, delay: 0.6 }],
        },
        {
          kind: 'spawn',
          enemy: 'jelly',
          count: 2,
          formation: { type: 'line', gap: 220 },
          movement: { id: 'slow-descent' },
          every: 12,
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 2,
      scale: 1.9,
      form: 'devourer-maw',
      pull: 60,
      program: [
        { kind: 'track-player', speed: 45, duration: 3.5 },
        { kind: 'dash', telegraph: 1, acceleration: 400, maxSpeed: 260, duration: 1.2 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.6, shielded: true },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'ion-spiral', every: 3.4, delay: 1 } },
        {
          part: 'core',
          weapon: {
            pattern: 'pulse-heavy',
            every: 2.4,
            delay: 1.8,
            salvo: { count: 2, interval: 0.24 },
          },
        },
        { part: 'emitter-left', weapon: { pattern: 'cross-laser-left', every: 4.4, delay: 2 } },
        { part: 'emitter-right', weapon: { pattern: 'cross-laser-right', every: 4.4, delay: 2 } },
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
  ],
};
