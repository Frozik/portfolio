import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const VINE_ANGLES = [150, 110, 70, 30] as const;
const VINE_IDS = VINE_ANGLES.map(degrees => `bulb-vine-${degrees}`);
const vineOffset = (degrees: number) => ({
  x: Math.round(Math.cos((degrees * Math.PI) / 180) * 34),
  y: Math.round(Math.sin((degrees * Math.PI) / 180) * 34),
});

/**
 * The jungle's sector boss. Phase one: a closed bud behind four vine bulbs lobs spores and calls
 * sporers. Phase two: it bursts into bloom, half again as large, and storms spores and thorns.
 * Phase three: the vines tear loose to hunt while the bloom fades into the canopy and strikes from
 * hiding.
 */
export const FOREST_MOTHER: BossSpec = {
  tier: 'boss',
  form: 'mother-bud',
  hoard: 700,
  music: 'boss',
  entry: [0.5, -0.25],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: 0 },
      radius: 26,
      hp: BOSS_HEALTH.boss,
      credits: 210,
      shieldedBy: VINE_IDS,
    },
    ...VINE_ANGLES.map((degrees, index) => ({
      id: VINE_IDS[index],
      role: 'pod' as const,
      offset: vineOffset(degrees),
      radius: 9,
      hp: 150,
      credits: 12,
    })),
  ],
  phases: [
    {
      untilHp: 0.66,
      invulnerableOnStart: 0,
      scale: 1.1,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 2.4, shielded: true },
        { kind: 'strafe', amplitude: 0.18, period: 9, duration: 9 },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'spore-lob', every: 2.2, delay: 1 } },
        ...VINE_IDS.map((part, index) => ({
          part,
          weapon: { pattern: 'sting' as const, every: 2.4, delay: 1.2 + index * 0.5 },
        })),
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'sporer',
          count: 2,
          formation: { type: 'line', gap: 200 },
          movement: { id: 'slow-descent' },
          every: 11,
        },
      ],
    },
    {
      untilHp: 0.33,
      invulnerableOnStart: 2,
      scale: 1.5,
      form: 'mother-bloom',
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.22], duration: 2, shielded: true },
        { kind: 'strafe', amplitude: 0.14, period: 10, duration: 10 },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'spore-storm', every: 2.8, delay: 1 } },
        { part: 'core', weapon: { pattern: 'thorn-fan-7', every: 2.2, delay: 2 } },
      ],
      actions: [
        {
          kind: 'spawn',
          enemy: 'hornet',
          count: 4,
          formation: { type: 'chain', spacing: 0.25 },
          movement: { id: 'swoop-left' },
          every: 9,
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: 1.5,
      form: 'mother-bloom',
      program: [
        { kind: 'track-player', speed: 35, duration: 4, camouflaged: true },
        { kind: 'hold', duration: 1.2 },
        { kind: 'glide', to: [0.5, 0.2], duration: 1.5, shielded: true },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'thorn-fan-7', every: 1.8, delay: 1 } },
        { part: 'core', weapon: { pattern: 'spore-lob', every: 2.4, delay: 1.6 } },
      ],
      actions: [
        {
          kind: 'detach',
          parts: VINE_IDS,
          program: [
            { kind: 'track-player', speed: 80, duration: 2.5 },
            { kind: 'dash', telegraph: 0.6, acceleration: 500, maxSpeed: 320, duration: 1 },
          ],
          weapons: [{ pattern: 'sting', every: 1.6, delay: 0.6 }],
        },
      ],
    },
  ],
};
