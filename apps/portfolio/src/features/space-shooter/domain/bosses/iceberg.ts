import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const ringOf = (count: number, reach: number, start: number) =>
  Array.from({ length: count }, (_, index) => {
    const angle = ((start + (index * 360) / count) * Math.PI) / 180;
    return { x: Math.round(Math.cos(angle) * reach), y: Math.round(Math.sin(angle) * reach) };
  });
const OUTER = ringOf(4, 34, 45);
const INNER = ringOf(4, 24, 0);
const SLAB = { role: 'armor', radius: 11, hp: 120, credits: 10 } as const;

/**
 * The ice moon's mini-boss, a core inside two shells of ice. Each phase it sheds a shell and gets
 * smaller and quicker: first it drifts and calls shardlings, then it fans needles, at last the bare
 * core darts at the player in bursts of ice.
 */
export const ICEBERG: BossSpec = {
  tier: 'mini-boss',
  form: 'iceberg',
  hoard: 260,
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
    ...OUTER.map((offset, index) => ({ id: `slab-out-${index}`, ...SLAB, offset, shedIn: 1 })),
    ...INNER.map((offset, index) => ({ id: `slab-in-${index}`, ...SLAB, offset, shedIn: 2 })),
  ],
  phases: [
    {
      untilHp: 0.66,
      invulnerableOnStart: 0,
      scale: 1.4,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 2, shielded: true },
        { kind: 'strafe', amplitude: 0.2, period: 7, duration: 7 },
      ],
      weapons: [{ part: 'core', weapon: { pattern: 'frost-pair', every: 1.8, delay: 1 } }],
      actions: [
        {
          kind: 'spawn',
          enemy: 'shardling',
          count: 2,
          formation: { type: 'line', gap: 200 },
          movement: { id: 'slow-descent' },
          every: 9,
        },
      ],
    },
    {
      untilHp: 0.33,
      invulnerableOnStart: 1.2,
      scale: 1.2,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'track-player', speed: 70, duration: 3, shielded: true },
        { kind: 'hold', duration: 1.5 },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'needle-fan-5', every: 1.6, delay: 0.8 } },
        { part: 'core', weapon: { pattern: 'frost-pair', every: 2.4, delay: 1.6 } },
      ],
      actions: [],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.2,
      scale: 1,
      program: [
        { kind: 'track-player', speed: 90, duration: 2.5 },
        { kind: 'dash', telegraph: 0.6, acceleration: 600, maxSpeed: 360, duration: 1 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.2, shielded: true },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'ice-burst', every: 2, delay: 0.8 } },
        { part: 'core', weapon: { pattern: 'frost-pair', every: 1.6, delay: 1.2 } },
      ],
      actions: [],
    },
  ],
};
