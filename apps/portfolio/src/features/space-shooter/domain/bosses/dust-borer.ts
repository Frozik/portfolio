import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const BORER_SCALE = 1.3;
const FLANK = { role: 'hull', radius: 16, hp: 1, credits: 0 } as const;
const MORTAR = { role: 'gun', radius: 10, hp: 120, credits: 15 } as const;
const RAILGUN = { role: 'gun', radius: 10, hp: 130, credits: 18, deploysIn: 1 } as const;

/**
 * Mars's sector boss, a sand-boring machine. Phase one: it paces the top behind its drill head,
 * lobs mortar shells and lets out strings of dust mites. Phase two: rail guns slide out; it
 * burrows out of sight and surfaces right above the player in a ring of grit. Phase three: the
 * drill head tears loose and rams on its own while the core hunts the player.
 */
export const DUST_BORER: BossSpec = {
  tier: 'boss',
  form: 'borer',
  hoard: 400,
  music: 'boss',
  entry: [0.5, -0.25],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: -6 },
      radius: 22,
      hp: BOSS_HEALTH.boss,
      credits: 150,
    },
    { id: 'flank-left', ...FLANK, offset: { x: -26, y: -4 } },
    { id: 'flank-right', ...FLANK, offset: { x: 26, y: -4 } },
    { id: 'drill', role: 'armor', offset: { x: 0, y: 32 }, radius: 15, hp: 280, credits: 30 },
    { id: 'mortar-left', ...MORTAR, offset: { x: -22, y: -24 } },
    { id: 'mortar-right', ...MORTAR, offset: { x: 22, y: -24 } },
    { id: 'railgun-left', ...RAILGUN, offset: { x: -38, y: 8 } },
    { id: 'railgun-right', ...RAILGUN, offset: { x: 38, y: 8 } },
  ],
  phases: [
    {
      untilHp: 0.7,
      invulnerableOnStart: 0,
      scale: BORER_SCALE,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.18], duration: 2.2 },
        { kind: 'strafe', amplitude: 0.22, period: 7, duration: 7 },
        { kind: 'hold', duration: 2, shielded: true },
      ],
      weapons: [
        { part: 'mortar-left', weapon: { pattern: 'mortar', every: 3, delay: 1.5 } },
        { part: 'mortar-right', weapon: { pattern: 'mortar', every: 3, delay: 3 } },
        {
          part: 'core',
          weapon: { pattern: 'bolt-burst-4', every: 2.4, delay: 1, muzzle: { x: 0, y: 30 } },
        },
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'mite',
          count: 5,
          formation: { type: 'chain', spacing: 0.25 },
          movement: { id: 'dive-at-player' },
          every: 9,
        },
      ],
    },
    {
      untilHp: 0.35,
      invulnerableOnStart: 1.5,
      scale: BORER_SCALE,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.18], duration: 1.4 },
        { kind: 'strafe', amplitude: 0.2, period: 6, duration: 5 },
        { kind: 'warp', fade: 0.6, aim: 1.2, offset: { x: 0, y: -190 }, shielded: true },
        { kind: 'hold', duration: 2.2 },
      ],
      weapons: [
        { part: 'railgun-left', weapon: { pattern: 'rail', every: 3.6, delay: 1.5 } },
        { part: 'railgun-right', weapon: { pattern: 'rail', every: 3.6, delay: 3.3 } },
        { part: 'mortar-left', weapon: { pattern: 'mortar', every: 3.4, delay: 2 } },
        { part: 'core', weapon: { pattern: 'sand-ring', every: 2.6, delay: 0.6 } },
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'skimmer',
          count: 2,
          formation: { type: 'line', gap: 160 },
          movement: { id: 'skim' },
          every: 12,
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: 1.15,
      program: [
        { kind: 'track-player', speed: 70, duration: 3 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.2 },
        { kind: 'hold', duration: 1.5 },
      ],
      weapons: [
        { part: 'mortar-left', weapon: { pattern: 'mortar', every: 2.2, delay: 1 } },
        { part: 'mortar-right', weapon: { pattern: 'mortar', every: 2.2, delay: 2.1 } },
        { part: 'core', weapon: { pattern: 'sand-ring', every: 2, delay: 1 } },
      ],
      actions: [
        {
          kind: 'detach',
          parts: ['drill'],
          program: [
            { kind: 'track-player', speed: 90, duration: 2 },
            { kind: 'dash', telegraph: 0.7, acceleration: 650, maxSpeed: 380, duration: 1.1 },
            { kind: 'glide', to: [0.5, 0.15], duration: 1.2 },
          ],
          weapons: [],
        },
      ],
    },
  ],
};
