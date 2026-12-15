import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const ARM = { role: 'gun', radius: 10, hp: 140, credits: 14, deploysIn: 1 } as const;

/**
 * The mining station's mini-boss, the crew's overseer. Phase one: under its shield it sends welders
 * in and presses slugs at the player. Phase two: two drill arms swing out and it bears down on the
 * player, cutting with torches while repair drones keep its crew alive.
 */
export const FOREMAN: BossSpec = {
  tier: 'mini-boss',
  form: 'foreman',
  hoard: 280,
  music: 'mini-boss',
  entry: [0.5, -0.25],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: 0 },
      radius: 20,
      hp: BOSS_HEALTH['mini-boss'],
      credits: 90,
    },
    { id: 'arm-left', ...ARM, offset: { x: -30, y: 12 } },
    { id: 'arm-right', ...ARM, offset: { x: 30, y: 12 } },
  ],
  phases: [
    {
      untilHp: 0.5,
      invulnerableOnStart: 0,
      scale: 1.25,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 2, shielded: true },
        { kind: 'strafe', amplitude: 0.22, period: 7, duration: 7 },
        { kind: 'hold', duration: 1.5, shielded: true },
      ],
      weapons: [{ part: 'core', weapon: { pattern: 'slug-burst', every: 2.2, delay: 1.2 } }],
      actions: [
        {
          kind: 'spawn',
          enemy: 'welder',
          count: 2,
          formation: { type: 'pair' },
          movement: { id: 'close-in' },
          every: 9,
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: 1.25,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'track-player', speed: 65, duration: 3.5 },
        { kind: 'dash', telegraph: 0.7, acceleration: 480, maxSpeed: 320, duration: 1 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.4, shielded: true },
      ],
      weapons: [
        { part: 'arm-left', weapon: { pattern: 'plasma-torch', every: 2.4, delay: 1 } },
        { part: 'arm-right', weapon: { pattern: 'plasma-torch', every: 2.4, delay: 2.2 } },
        { part: 'core', weapon: { pattern: 'slug-burst', every: 2.6, delay: 1.6 } },
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'medic',
          count: 1,
          formation: { type: 'single' },
          movement: { id: 'weave-descent' },
          every: 12,
        },
      ],
    },
  ],
};
