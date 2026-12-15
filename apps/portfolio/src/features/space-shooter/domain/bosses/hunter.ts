import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

/**
 * A small, quick mini-boss that hunts by warping. It fades out, a reticle marks where it will
 * come out beside the player, then it fires energy clots point-blank, three at a time; between
 * warps it sends lenses — three pale blue fronts in a row, aimed at the player, bending the view
 * like a heavy mass. Out of sight it cannot be hurt, and its shield drops only in the moment it
 * strikes. Phase two: it keeps to the top of the screen, sends its lenses more often and only now
 * and then warps in to strike.
 */
export const HUNTER: BossSpec = {
  tier: 'mini-boss',
  form: 'hunter',
  hoard: 160,
  music: 'mini-boss',
  entry: [0.5, -0.2],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: 0 },
      radius: 20,
      hp: BOSS_HEALTH['mini-boss'],
      credits: 80,
    },
  ],
  phases: [
    {
      untilHp: 0.5,
      invulnerableOnStart: 0,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 1.6, shielded: true },
        { kind: 'hold', duration: 1.4, shielded: true },
        { kind: 'warp', fade: 0.45, aim: 1, offset: { x: 90, y: -110 }, shielded: true },
        { kind: 'hold', duration: 1.6 },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'clot-burst-3', every: 1.3, delay: 0.4 } },
        {
          part: 'core',
          weapon: {
            pattern: 'pulse-wave',
            every: 3.4,
            delay: 1.6,
            salvo: { count: 3, interval: 0.55 },
          },
        },
      ],
      actions: [],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.16], duration: 1.2, shielded: true },
        { kind: 'strafe', amplitude: 0.25, period: 6, duration: 6 },
        { kind: 'warp', fade: 0.35, aim: 0.8, offset: { x: 90, y: -120 }, shielded: true },
        { kind: 'hold', duration: 1.2 },
      ],
      weapons: [
        {
          part: 'core',
          weapon: {
            pattern: 'pulse-wave',
            every: 2.2,
            delay: 1.2,
            salvo: { count: 3, interval: 0.55 },
          },
        },
        { part: 'core', weapon: { pattern: 'clot-burst-3', every: 1.4, delay: 0.6 } },
      ],
      actions: [],
    },
  ],
};
