import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const TENTACLE_ANGLES = [150, 120, 90, 60, 30] as const;
const TENTACLE_REACH = 42;
const TENTACLE_IDS = TENTACLE_ANGLES.map(degrees => `tentacle-${degrees}`);
const tentacleOffset = (degrees: number): { x: number; y: number } => ({
  x: Math.round(Math.cos((degrees * Math.PI) / 180) * TENTACLE_REACH),
  y: Math.round(Math.sin((degrees * Math.PI) / 180) * TENTACLE_REACH),
});

/**
 * The nebula's sector boss, a jelly the size of a ship. Phase one: a fringe of tentacles shields
 * its heart and spits blue bolts while it sends double pulse arcs and calls jellies. Phase two: it
 * swells, sows ion seeds and casts off half its tentacles to hunt on their own. Phase three: the
 * rest break away and the swollen bell spins ion spirals between its arcs.
 */
export const MOTHER_JELLY: BossSpec = {
  tier: 'boss',
  form: 'mother-jelly',
  hoard: 450,
  music: 'boss',
  entry: [0.5, -0.25],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: -6 },
      radius: 26,
      hp: BOSS_HEALTH.boss,
      credits: 160,
      shieldedBy: TENTACLE_IDS,
    },
    ...TENTACLE_ANGLES.map((degrees, index) => ({
      id: TENTACLE_IDS[index],
      role: 'pod' as const,
      offset: tentacleOffset(degrees),
      radius: 9,
      hp: 90,
      credits: 12,
    })),
  ],
  phases: [
    {
      untilHp: 0.66,
      invulnerableOnStart: 0,
      scale: 1.15,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.22], duration: 2.5, shielded: true },
        { kind: 'strafe', amplitude: 0.25, period: 7, duration: 8 },
        { kind: 'track-player', speed: 50, duration: 4 },
      ],
      weapons: [
        {
          part: 'core',
          weapon: {
            pattern: 'pulse-heavy',
            every: 3,
            delay: 1.5,
            salvo: { count: 2, interval: 0.24 },
          },
        },
        ...TENTACLE_IDS.map((part, index) => ({
          part,
          weapon: { pattern: 'bolt-blue-pair' as const, every: 2.8, delay: 1 + index * 0.45 },
        })),
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'jelly',
          count: 2,
          formation: { type: 'line', gap: 220 },
          movement: { id: 'slow-descent' },
          every: 11,
        },
      ],
    },
    {
      untilHp: 0.33,
      invulnerableOnStart: 1.5,
      scale: 1.35,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 1.6, shielded: true },
        { kind: 'strafe', amplitude: 0.2, period: 8, duration: 8 },
      ],
      weapons: [
        {
          part: 'core',
          weapon: {
            pattern: 'pulse-heavy',
            every: 2.4,
            delay: 1,
            salvo: { count: 2, interval: 0.24 },
          },
        },
        { part: 'core', weapon: { pattern: 'ion-seed', every: 1.8, delay: 2 } },
        ...TENTACLE_IDS.slice(3).map(part => ({
          part,
          weapon: { pattern: 'bolt-blue-pair' as const, every: 2.4, delay: 1.5 },
        })),
      ],
      actions: [
        {
          kind: 'detach',
          parts: TENTACLE_IDS.slice(0, 3),
          program: [
            { kind: 'track-player', speed: 75, duration: 3 },
            { kind: 'hold', duration: 0.8 },
          ],
          weapons: [{ pattern: 'bolt-blue-pair', every: 1.6, delay: 0.6 }],
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: 1.55,
      program: [
        { kind: 'track-player', speed: 45, duration: 4 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.5, shielded: true },
        { kind: 'hold', duration: 2.5 },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'ion-spiral', every: 4, delay: 1.5 } },
        { part: 'core', weapon: { pattern: 'pulse-single', every: 1.6, delay: 0.8 } },
      ],
      actions: [
        {
          kind: 'detach',
          parts: TENTACLE_IDS.slice(3),
          program: [
            { kind: 'track-player', speed: 85, duration: 2.5 },
            { kind: 'dash', telegraph: 0.6, acceleration: 500, maxSpeed: 320, duration: 1 },
          ],
          weapons: [{ pattern: 'bolt-blue-pair', every: 1.4, delay: 0.5 }],
        },
      ],
    },
  ],
};
