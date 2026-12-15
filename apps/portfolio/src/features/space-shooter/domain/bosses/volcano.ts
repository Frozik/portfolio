import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

/**
 * The lava world's sector boss, a volcano that rises out of the lava and grows as it wakes.
 * Phase one: only its crater shows, lobbing fireballs and calling salamanders. Phase two: it
 * rises half out, ringing the field with embers and fanning plasma. Phase three: it dives into the
 * lava and bursts out above the player in a fire spiral, again and again.
 */
export const VOLCANO: BossSpec = {
  tier: 'boss',
  form: 'volcano',
  hoard: 650,
  music: 'boss',
  entry: [0.5, -0.25],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: 0 },
      radius: 28,
      hp: BOSS_HEALTH.boss,
      credits: 200,
    },
  ],
  phases: [
    {
      untilHp: 0.66,
      invulnerableOnStart: 0,
      scale: 1.1,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.18], duration: 2.4, shielded: true },
        { kind: 'strafe', amplitude: 0.18, period: 9, duration: 9 },
      ],
      weapons: [{ part: 'core', weapon: { pattern: 'fire-lob', every: 1.8, delay: 1 } }],
      actions: [
        {
          kind: 'spawn',
          enemy: 'salamander',
          count: 2,
          formation: { type: 'pair' },
          movement: { id: 'cross-screen' },
          every: 10,
        },
      ],
    },
    {
      untilHp: 0.33,
      invulnerableOnStart: 1.5,
      scale: 1.4,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 1.6, shielded: true },
        { kind: 'strafe', amplitude: 0.15, period: 9, duration: 9 },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'ember-ring', every: 2.6, delay: 1 } },
        {
          part: 'core',
          weapon: { pattern: 'plasma-fan', every: 3, delay: 2, muzzle: { x: 0, y: 30 } },
        },
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'ash-mote',
          count: 5,
          formation: { type: 'chain', spacing: 0.25 },
          movement: { id: 'spiral-in' },
          every: 12,
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: 1.6,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'warp', fade: 0.6, aim: 1.1, offset: { x: 0, y: -200 }, shielded: true },
        { kind: 'hold', duration: 2.4 },
        { kind: 'glide', to: [0.5, 0.18], duration: 1.4, shielded: true },
        { kind: 'hold', duration: 1.5 },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'fire-spiral', every: 3.4, delay: 0.5 } },
        { part: 'core', weapon: { pattern: 'fire-lob', every: 1.6, delay: 1 } },
      ],
      actions: [],
    },
  ],
};
