import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const SAW = { role: 'gun', radius: 13, hp: 220, credits: 20 } as const;
const COIL = { role: 'gun', radius: 9, hp: 160, credits: 16, deploysIn: 1 } as const;

/**
 * The mining station's sector boss, a mining machine wider than a ship. Phase one: two spinning saw
 * arms flank it as it sweeps the top, pressing slugs and dumping crates while welders come in.
 * Phase two: arc coils rise from its deck and the saws break loose to cut on their own. Phase three:
 * it sweeps orange torches across the field and showers crates while it charges.
 */
export const HARVESTER: BossSpec = {
  tier: 'boss',
  form: 'harvester',
  hoard: 600,
  music: 'boss',
  entry: [0.5, -0.25],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: -4 },
      radius: 26,
      hp: BOSS_HEALTH.boss,
      credits: 190,
    },
    { id: 'saw-left', ...SAW, offset: { x: -40, y: 14 } },
    { id: 'saw-right', ...SAW, offset: { x: 40, y: 14 } },
    { id: 'coil-left', ...COIL, offset: { x: -18, y: -28 } },
    { id: 'coil-right', ...COIL, offset: { x: 18, y: -28 } },
  ],
  phases: [
    {
      untilHp: 0.66,
      invulnerableOnStart: 0,
      scale: 1.35,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.18], duration: 2.4, shielded: true },
        { kind: 'strafe', amplitude: 0.2, period: 8, duration: 8 },
      ],
      weapons: [
        {
          part: 'core',
          weapon: { pattern: 'slug-burst', every: 2.4, delay: 1.2, muzzle: { x: 0, y: 30 } },
        },
        { part: 'core', weapon: { pattern: 'crate-drop', every: 1.8, delay: 2 } },
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'welder',
          count: 2,
          formation: { type: 'pair' },
          movement: { id: 'close-in' },
          every: 10,
        },
      ],
    },
    {
      untilHp: 0.33,
      invulnerableOnStart: 1.5,
      scale: 1.35,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.18], duration: 1.6, shielded: true },
        { kind: 'strafe', amplitude: 0.15, period: 9, duration: 9 },
      ],
      weapons: [
        { part: 'coil-left', weapon: { pattern: 'arc-strike', every: 2.2, delay: 1 } },
        { part: 'coil-right', weapon: { pattern: 'arc-strike', every: 2.2, delay: 2.1 } },
        { part: 'core', weapon: { pattern: 'crate-drop', every: 1.6, delay: 1.5 } },
      ],
      actions: [
        {
          kind: 'detach',
          parts: ['saw-left', 'saw-right'],
          program: [
            { kind: 'track-player', speed: 80, duration: 2.5 },
            { kind: 'dash', telegraph: 0.6, acceleration: 560, maxSpeed: 340, duration: 1 },
            { kind: 'glide', to: [0.5, 0.2], duration: 1.2 },
          ],
          weapons: [],
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: 1.45,
      program: [
        { kind: 'strafe', amplitude: 0.25, period: 5, duration: 5 },
        { kind: 'track-player', speed: 70, duration: 3 },
        { kind: 'dash', telegraph: 0.8, acceleration: 500, maxSpeed: 330, duration: 1.1 },
        { kind: 'glide', to: [0.5, 0.18], duration: 1.4, shielded: true },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'torch-sweep', every: 4, delay: 1.5 } },
        { part: 'core', weapon: { pattern: 'crate-drop', every: 1.1, delay: 0.8 } },
        { part: 'coil-left', weapon: { pattern: 'arc-strike', every: 1.8, delay: 1 } },
      ],
      actions: [],
    },
  ],
};
