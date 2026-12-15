import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const TWIN = { role: 'gun', radius: 18, hp: 600, credits: 40 } as const;

/**
 * The fleet's mini-boss: two frigates flying as one, a beam between them, their link amidships.
 * Phase one: they hold formation, broadsiding the flanks and needling the player. Phase two: one
 * twin breaks away to hunt on its own while the other closes in, its guns doubled in rage.
 */
export const TWINS: BossSpec = {
  tier: 'mini-boss',
  form: 'twins',
  hoard: 340,
  music: 'mini-boss',
  entry: [0.5, -0.25],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: 0 },
      radius: 12,
      hp: BOSS_HEALTH['mini-boss'],
      credits: 100,
    },
    { id: 'twin-left', ...TWIN, offset: { x: -56, y: 0 } },
    { id: 'twin-right', ...TWIN, offset: { x: 56, y: 0 } },
  ],
  phases: [
    {
      untilHp: 0.5,
      invulnerableOnStart: 0,
      scale: 1.1,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 2, shielded: true },
        { kind: 'strafe', amplitude: 0.15, period: 7, duration: 7 },
      ],
      weapons: [
        { part: 'twin-left', weapon: { pattern: 'broadside-left', every: 3, delay: 1 } },
        { part: 'twin-right', weapon: { pattern: 'broadside-right', every: 3, delay: 1.5 } },
        { part: 'twin-left', weapon: { pattern: 'needle-burst-3', every: 2, delay: 2 } },
        { part: 'twin-right', weapon: { pattern: 'needle-burst-3', every: 2, delay: 3 } },
        { part: 'core', weapon: { pattern: 'laser-short', every: 3.4, delay: 2.5 } },
      ],
      actions: [],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: 1.1,
      program: [
        { kind: 'track-player', speed: 70, duration: 3 },
        { kind: 'dash', telegraph: 0.7, acceleration: 520, maxSpeed: 330, duration: 1 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.4, shielded: true },
      ],
      weapons: [
        { part: 'twin-right', weapon: { pattern: 'needle-burst-3', every: 1, delay: 0.6 } },
        { part: 'twin-right', weapon: { pattern: 'broadside-right', every: 2, delay: 1 } },
        { part: 'core', weapon: { pattern: 'laser-short', every: 2.4, delay: 1.5 } },
      ],
      actions: [
        {
          kind: 'detach',
          parts: ['twin-left'],
          program: [
            { kind: 'track-player', speed: 75, duration: 3 },
            { kind: 'dash', telegraph: 0.6, acceleration: 500, maxSpeed: 320, duration: 1 },
          ],
          weapons: [
            { pattern: 'needle-burst-3', every: 1.2, delay: 0.5 },
            { pattern: 'broadside-left', every: 2.4, delay: 1 },
          ],
        },
      ],
    },
  ],
};
