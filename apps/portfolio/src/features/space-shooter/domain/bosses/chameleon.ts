import type { BossSpec } from './boss-definition';

const GUN = { role: 'gun', radius: 12, hp: 55, credits: 12, deploysIn: 1, shedIn: 2 } as const;

/**
 * A mini-boss that changes form, armed with amber shards that crack into splinters in flight;
 * in every form it now and then takes on the colours of the ground for a while. A quick fighter first; then it unfolds into a fortress twice
 * the size, four guns sliding out on booms that shield the core, the lower two sweeping beams into a
 * closing cross; at last its wings split off as
 * two interceptors, whatever guns are left break off, and the bare core is finished alone.
 */
export const CHAMELEON: BossSpec = {
  tier: 'mini-boss',
  form: 'chameleon-fighter',
  hoard: 200,
  music: 'mini-boss',
  entry: [0.5, -0.2],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: 0 },
      radius: 18,
      hp: 2000,
      credits: 80,
      shieldedBy: ['gun-1', 'gun-2', 'gun-3', 'gun-4'],
    },
    { id: 'wing-left', role: 'gun', offset: { x: -24, y: -4 }, radius: 12, hp: 60, credits: 15 },
    { id: 'wing-right', role: 'gun', offset: { x: 24, y: -4 }, radius: 12, hp: 60, credits: 15 },
    { id: 'gun-1', ...GUN, offset: { x: -30, y: -22 } },
    { id: 'gun-2', ...GUN, offset: { x: 30, y: -22 } },
    { id: 'gun-3', ...GUN, offset: { x: -30, y: 22 } },
    { id: 'gun-4', ...GUN, offset: { x: 30, y: 22 } },
  ],
  phases: [
    {
      untilHp: 0.7,
      invulnerableOnStart: 0,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 1.6 },
        { kind: 'strafe', amplitude: 0.35, period: 2.6, duration: 7.8 },
        { kind: 'strafe', amplitude: 0.1, period: 8, duration: 4, camouflaged: true },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'shard-fan-3', every: 1.8, delay: 1 } },
        { part: 'wing-left', weapon: { pattern: 'shard-aimed', every: 2.4, delay: 1.6 } },
        { part: 'wing-right', weapon: { pattern: 'shard-aimed', every: 2.4, delay: 2.8 } },
      ],
      actions: [],
    },
    {
      untilHp: 0.35,
      invulnerableOnStart: 2,
      scale: 1.6,
      form: 'chameleon-fortress',
      program: [
        { kind: 'glide', to: [0.5, 0.24], duration: 2 },
        { kind: 'strafe', amplitude: 0.12, period: 8, duration: 16 },
        { kind: 'hold', duration: 5, camouflaged: true },
      ],
      weapons: [
        { part: 'gun-1', weapon: { pattern: 'shard-aimed', every: 2.4, delay: 2.4 } },
        { part: 'gun-2', weapon: { pattern: 'shard-aimed', every: 2.4, delay: 3.6 } },
        { part: 'gun-3', weapon: { pattern: 'cross-beam-left', every: 5, delay: 3 } },
        { part: 'gun-4', weapon: { pattern: 'cross-beam-right', every: 5, delay: 3 } },
        { part: 'core', weapon: { pattern: 'shard-fan-3', every: 3.2, delay: 4.5 } },
      ],
      actions: [],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.2,
      scale: 1,
      form: 'chameleon-core',
      program: [
        { kind: 'track-player', speed: 90, duration: 3 },
        { kind: 'dash', telegraph: 0.7, acceleration: 500, maxSpeed: 320, duration: 1 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.4 },
        { kind: 'track-player', speed: 40, duration: 2.5, camouflaged: true },
      ],
      weapons: [{ part: 'core', weapon: { pattern: 'shard-ring-5', every: 2.4, delay: 1 } }],
      actions: [
        {
          kind: 'detach',
          parts: ['wing-left', 'wing-right'],
          program: [
            { kind: 'track-player', speed: 90, duration: 2.5 },
            { kind: 'hold', duration: 0.5 },
          ],
          weapons: [{ pattern: 'shard-aimed', every: 1.4, delay: 0.5 }],
        },
      ],
    },
  ],
};
