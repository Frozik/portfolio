import { BOSS_HEALTH, type BossSpec } from './boss-definition';

const CORE_HP = BOSS_HEALTH['mini-boss'];
/** Each wing gun and each laser carries a fifth of the boss's health. */
const MOUNT_HP = CORE_HP * 0.2;
const LASER = { role: 'gun', radius: 12, hp: MOUNT_HP, credits: 20, deploysIn: 2 } as const;
const WING = { role: 'gun', radius: 12, hp: MOUNT_HP, credits: 15 } as const;

/**
 * A mini-boss fighter armed with amber shards that crack into splinters in flight. Its trick is
 * hiding: it keeps ducking into the colours of the ground, all but invisible and holding its fire,
 * then shows itself nearby and attacks. It keeps its hull and size throughout, and its health
 * falls in four steps: its wing guns shield the core and carry two fifths of it; bare, it loses a
 * tenth; lasers slide out of its flanks, shield the core again and carry two fifths more, firing
 * beams straight down that then part outward and never cross; bare again, it hunts the ship for
 * the last tenth.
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
      hp: CORE_HP,
      credits: 80,
      shieldedBy: ['wing-left', 'wing-right', 'laser-left', 'laser-right'],
    },
    { id: 'wing-left', ...WING, offset: { x: -24, y: -4 } },
    { id: 'wing-right', ...WING, offset: { x: 24, y: -4 } },
    { id: 'laser-left', ...LASER, offset: { x: -48, y: 4 } },
    { id: 'laser-right', ...LASER, offset: { x: 48, y: 4 } },
  ],
  phases: [
    {
      untilHp: 0.6,
      invulnerableOnStart: 0,
      scale: 1.4,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 1.6 },
        { kind: 'strafe', amplitude: 0.3, period: 2.6, duration: 3 },
        { kind: 'glide', to: [0.32, 0.18], duration: 1.8, camouflaged: true },
        { kind: 'hold', duration: 1.3, camouflaged: true },
        { kind: 'strafe', amplitude: 0.25, period: 2.6, duration: 3 },
        { kind: 'glide', to: [0.68, 0.22], duration: 1.8, camouflaged: true },
        { kind: 'hold', duration: 1.3, camouflaged: true },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'shard-fan-3', every: 1.6, delay: 0.5 } },
        { part: 'wing-left', weapon: { pattern: 'shard-aimed', every: 2.2, delay: 0.9 } },
        { part: 'wing-right', weapon: { pattern: 'shard-aimed', every: 2.2, delay: 1.4 } },
      ],
      actions: [],
    },
    {
      untilHp: 0.5,
      invulnerableOnStart: 0.6,
      scale: 1.4,
      program: [
        { kind: 'strafe', amplitude: 0.3, period: 2.6, duration: 3 },
        { kind: 'glide', to: [0.4, 0.2], duration: 1.8, camouflaged: true },
        { kind: 'hold', duration: 1.3, camouflaged: true },
      ],
      weapons: [{ part: 'core', weapon: { pattern: 'shard-fan-3', every: 1.2, delay: 0.4 } }],
      actions: [],
    },
    {
      untilHp: 0.1,
      invulnerableOnStart: 1.2,
      scale: 1.4,
      program: [
        { kind: 'glide', to: [0.5, 0.24], duration: 2 },
        { kind: 'strafe', amplitude: 0.12, period: 8, duration: 3.4 },
        { kind: 'glide', to: [0.3, 0.22], duration: 1.8, camouflaged: true },
        { kind: 'hold', duration: 1, camouflaged: true },
        { kind: 'strafe', amplitude: 0.12, period: 8, duration: 3.4 },
        { kind: 'glide', to: [0.7, 0.22], duration: 1.8, camouflaged: true },
        { kind: 'hold', duration: 1, camouflaged: true },
      ],
      weapons: [
        { part: 'laser-left', weapon: { pattern: 'flank-beam-left', every: 4, delay: 0.6 } },
        { part: 'laser-right', weapon: { pattern: 'flank-beam-right', every: 4, delay: 0.6 } },
        { part: 'core', weapon: { pattern: 'shard-fan-3', every: 1.5, delay: 0.3 } },
      ],
      actions: [],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 0.8,
      scale: 1.4,
      program: [
        { kind: 'track-player', speed: 90, duration: 4 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.4 },
        { kind: 'track-player', speed: 20, duration: 1.8, camouflaged: true },
        { kind: 'hold', duration: 0.8, camouflaged: true },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'shard-ring-5', every: 1.8, delay: 0.3 } },
        { part: 'core', weapon: { pattern: 'shard-fan-3', every: 2.4, delay: 1.2 } },
      ],
      actions: [],
    },
  ],
};
