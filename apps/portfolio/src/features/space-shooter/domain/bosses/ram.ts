import { BOSS_SHIELD, type BossMove, type BossSpec, BOSS_HEALTH } from './boss-definition';

/** The Ram is a heavy hull, a size above the other mini-bosses. */
const RAM_SCALE = 1.3;
const PLATE = { role: 'armor', radius: 11, hp: 70, credits: 10, shedIn: 2 } as const;
const HULL = { role: 'hull', radius: 14, hp: 1, credits: 0 } as const;
const LAUNCHER = { role: 'gun', radius: 8, hp: 40, credits: 12, inside: true } as const;
/** Each launcher fires one rocket per opening; they home in for far less than the level's time. */
const ROCKET = {
  pattern: 'rocket-aimed',
  every: 10,
  delay: 0.6,
  tuning: { homingSeconds: 10 },
} as const;

/** It raises its shield as it locks on and keeps it up through the ram. */
const ram = (telegraph: number, speed: number): BossMove => ({
  kind: 'dash',
  shielded: true,
  telegraph,
  acceleration: speed * 1.8,
  maxSpeed: speed,
  duration: 1.1,
});
/** After a ram it brakes, still facing the player, its shield down. */
const recover = (duration: number): BossMove => ({ kind: 'hold', duration });
const split: BossMove = { kind: 'split', width: 14, open: 0.5, duration: 2.6 };

/**
 * A mini-boss that rams. Its hull is three sections: a centre wedge with the core and two side
 * sections that slide apart to bare a rocket launcher each. Phase one: a pendulum behind three front
 * plates that soak the shots. Phase two: its shield goes up for every ram and down once it brakes,
 * so it is hurt at the top of the screen; now and then it splits to fire two rockets. Phase three: the plates break off,
 * it rams more often and sows mines behind it.
 */
export const RAM: BossSpec = {
  tier: 'mini-boss',
  form: 'ram',
  facesPlayer: true,
  hoard: 180,
  music: 'mini-boss',
  entry: [0.5, -0.2],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: -4 },
      radius: 16,
      hp: BOSS_HEALTH['mini-boss'],
      credits: 80,
    },
    { id: 'launcher-left', ...LAUNCHER, offset: { x: -17, y: -10 } },
    { id: 'launcher-right', ...LAUNCHER, offset: { x: 17, y: -10 } },
    { id: 'hull-left', ...HULL, offset: { x: -19, y: -14 }, splits: -1, covers: 'launcher-left' },
    { id: 'hull-right', ...HULL, offset: { x: 19, y: -14 }, splits: 1, covers: 'launcher-right' },
    { id: 'plate-1', ...PLATE, offset: { x: 0, y: 30 } },
    { id: 'plate-2', ...PLATE, offset: { x: -14, y: 20 } },
    { id: 'plate-3', ...PLATE, offset: { x: 14, y: 20 } },
  ],
  phases: [
    {
      untilHp: 0.7,
      invulnerableOnStart: 0,
      scale: RAM_SCALE,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 2 },
        { kind: 'strafe', amplitude: 0.3, period: 4, duration: 8 },
      ],
      weapons: [{ part: 'core', weapon: { pattern: 'buckshot-9', every: 1.8, delay: 1.2 } }],
      actions: [],
    },
    {
      untilHp: 0.3,
      invulnerableOnStart: 1,
      scale: RAM_SCALE,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.18], duration: 1.2 },
        ram(0.9, 420),
        recover(1.8),
        { kind: 'glide', to: [0.3, 0.2], duration: 1.2 },
        split,
        ram(0.9, 420),
        recover(1.8),
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'aimed-3', every: 2.2, delay: 1 } },
        { part: 'launcher-left', weapon: ROCKET },
        { part: 'launcher-right', weapon: { ...ROCKET, delay: 0.9 } },
      ],
      actions: [],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.2,
      scale: RAM_SCALE,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.15], duration: 1 },
        ram(0.6, 480),
        recover(1.1),
        { kind: 'glide', to: [0.7, 0.18], duration: 1 },
        split,
        ram(0.6, 480),
        recover(1.1),
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'mines', every: 0.5, delay: 0.5 } },
        { part: 'core', weapon: { pattern: 'buckshot-9', every: 2.4, delay: 1.5 } },
        { part: 'launcher-left', weapon: ROCKET },
        { part: 'launcher-right', weapon: { ...ROCKET, delay: 0.9 } },
      ],
      actions: [],
    },
  ],
};
