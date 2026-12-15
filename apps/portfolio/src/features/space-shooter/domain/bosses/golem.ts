import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const FIST = { role: 'gun', radius: 11, hp: 200, credits: 16 } as const;
const PLATE = { role: 'armor', radius: 10, hp: 90, credits: 8, shedIn: 1 } as const;

/**
 * The lava world's mini-boss, a hulk of basalt. Phase one: behind lava plates it lumbers along
 * the top, fanning plasma and lobbing fireballs. Phase two: the plates slough off, its fists tear
 * loose to pound at the player on their own and the furnace heart spins embers.
 */
export const GOLEM: BossSpec = {
  tier: 'mini-boss',
  form: 'golem',
  hoard: 300,
  music: 'mini-boss',
  entry: [0.5, -0.25],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: 0 },
      radius: 20,
      hp: BOSS_HEALTH['mini-boss'],
      credits: 100,
    },
    { id: 'fist-left', ...FIST, offset: { x: -34, y: 14 } },
    { id: 'fist-right', ...FIST, offset: { x: 34, y: 14 } },
    { id: 'plate-1', ...PLATE, offset: { x: 0, y: 24 } },
    { id: 'plate-2', ...PLATE, offset: { x: -16, y: 18 } },
    { id: 'plate-3', ...PLATE, offset: { x: 16, y: 18 } },
  ],
  phases: [
    {
      untilHp: 0.5,
      invulnerableOnStart: 0,
      scale: 1.3,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 2.2, shielded: true },
        { kind: 'strafe', amplitude: 0.2, period: 8, duration: 8 },
      ],
      weapons: [
        {
          part: 'core',
          weapon: { pattern: 'plasma-fan', every: 2.4, delay: 1, muzzle: { x: 0, y: 26 } },
        },
        { part: 'fist-left', weapon: { pattern: 'fire-lob', every: 3, delay: 1.6 } },
        { part: 'fist-right', weapon: { pattern: 'fire-lob', every: 3, delay: 3 } },
      ],
      actions: [],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: 1.15,
      program: [
        { kind: 'track-player', speed: 60, duration: 3 },
        { kind: 'hold', duration: 1.5, shielded: true },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'fire-spiral', every: 3.6, delay: 1.4 } },
        { part: 'core', weapon: { pattern: 'ember-spray', every: 1.4, delay: 0.6 } },
      ],
      actions: [
        {
          kind: 'detach',
          parts: ['fist-left', 'fist-right'],
          program: [
            { kind: 'track-player', speed: 85, duration: 2.2 },
            { kind: 'dash', telegraph: 0.6, acceleration: 560, maxSpeed: 340, duration: 1 },
            { kind: 'glide', to: [0.5, 0.2], duration: 1.2 },
          ],
          weapons: [{ pattern: 'ember-spray', every: 1.8, delay: 0.8 }],
        },
      ],
    },
  ],
};
