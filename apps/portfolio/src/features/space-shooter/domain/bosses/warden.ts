import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const PRISM = { role: 'gun', radius: 9, hp: 180, credits: 16 } as const;

/**
 * The anomaly's mini-boss, a lens that guards the way in. Phase one: under its shield it splits
 * light through three prisms into red, white and blue beams and calls phantoms. Phase two: it
 * blinks across the field, comes out beside the player and drags the ship towards itself while
 * an ion spiral turns.
 */
export const WARDEN: BossSpec = {
  tier: 'mini-boss',
  form: 'warden',
  hoard: 380,
  music: 'mini-boss',
  entry: [0.5, -0.25],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: 0 },
      radius: 18,
      hp: BOSS_HEALTH['mini-boss'],
      credits: 120,
    },
    { id: 'prism-left', ...PRISM, offset: { x: -30, y: 10 } },
    { id: 'prism-middle', ...PRISM, offset: { x: 0, y: 30 } },
    { id: 'prism-right', ...PRISM, offset: { x: 30, y: 10 } },
  ],
  phases: [
    {
      untilHp: 0.5,
      invulnerableOnStart: 0,
      scale: 1.25,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 2, shielded: true },
        { kind: 'strafe', amplitude: 0.2, period: 8, duration: 8 },
      ],
      weapons: [
        { part: 'prism-left', weapon: { pattern: 'prism-red', every: 3, delay: 1.2 } },
        { part: 'prism-middle', weapon: { pattern: 'prism-white', every: 3, delay: 1.8 } },
        { part: 'prism-right', weapon: { pattern: 'prism-blue', every: 3, delay: 2.4 } },
        { part: 'core', weapon: { pattern: 'bolt-void-pair', every: 1.6, delay: 0.8 } },
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'phantom',
          count: 2,
          formation: { type: 'pair' },
          movement: { id: 'zigzag' },
          every: 10,
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: 1.25,
      shield: BOSS_SHIELD,
      pull: 25,
      program: [
        { kind: 'warp', fade: 0.4, aim: 0.9, offset: { x: 100, y: -150 }, shielded: true },
        { kind: 'hold', duration: 1.8 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.4, shielded: true },
        { kind: 'hold', duration: 1.5 },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'ion-spiral', every: 3.4, delay: 1 } },
        { part: 'prism-middle', weapon: { pattern: 'prism-red', every: 2.2, delay: 0.6 } },
      ],
      actions: [],
    },
  ],
};
