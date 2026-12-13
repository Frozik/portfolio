import type { BossSpec } from './boss-definition';

/**
 * Sector I mini-boss: a bar of two gun wings around a shielded core. Phase one: the wings must
 * go before the core can be hurt. Phase two: whatever is left splits apart and flanks the player.
 */
export const SENTINEL: BossSpec = {
  tier: 'mini-boss',
  form: 'sentinel',
  hoard: 150,
  music: 'mini-boss',
  entry: [0.5, -0.2],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: 0 },
      radius: 22,
      hp: 250,
      credits: 60,
      shieldedBy: ['wing-left', 'wing-right'],
    },
    { id: 'wing-left', role: 'gun', offset: { x: -40, y: 4 }, radius: 16, hp: 45, credits: 15 },
    { id: 'wing-right', role: 'gun', offset: { x: 40, y: 4 }, radius: 16, hp: 45, credits: 15 },
  ],
  phases: [
    {
      untilHp: 0.5,
      invulnerableOnStart: 0,
      program: [
        { kind: 'glide', to: [0.5, 0.22], duration: 2 },
        { kind: 'strafe', amplitude: 0.25, period: 5, duration: 10 },
      ],
      weapons: [
        { part: 'wing-left', weapon: { pattern: 'fan-5', every: 2.4, delay: 1 } },
        { part: 'wing-right', weapon: { pattern: 'fan-5', every: 2.4, delay: 2.2 } },
        { part: 'core', weapon: { pattern: 'aimed-3', every: 2, delay: 1.5 } },
      ],
      actions: [],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.2,
      program: [
        { kind: 'track-player', speed: 80, duration: 4 },
        { kind: 'dash', telegraph: 0.7, acceleration: 480, maxSpeed: 300, duration: 1.2 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.4 },
      ],
      weapons: [{ part: 'core', weapon: { pattern: 'ring-12', every: 2.6, delay: 1 } }],
      actions: [
        {
          kind: 'detach',
          parts: ['wing-left', 'wing-right'],
          program: [
            { kind: 'track-player', speed: 70, duration: 3 },
            { kind: 'hold', duration: 0.6 },
          ],
          weapons: [{ pattern: 'needle-3', every: 1.3, delay: 0.6 }],
        },
      ],
    },
  ],
};
