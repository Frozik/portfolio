import { BOSS_SHIELD, type BossSpec, BOSS_HEALTH } from './boss-definition';

const BULB_ANGLES = [0, 60, 120, 180, 240, 300] as const;
const BULB_IDS = BULB_ANGLES.map(degrees => `bulb-${degrees}`);
const bulbOffset = (degrees: number) => ({
  x: Math.round(Math.cos((degrees * Math.PI) / 180) * 36),
  y: Math.round(Math.sin((degrees * Math.PI) / 180) * 36),
});

/**
 * The jungle's mini-boss, a living hive. Phase one: six spore bulbs shield its heart and sting
 * while hornets pour out of it. Phase two: the bulbs tear loose and hunt the player, and the bare
 * hive throws thorn fans and spore storms.
 */
export const ROOT_HIVE: BossSpec = {
  tier: 'mini-boss',
  form: 'root-hive',
  hoard: 320,
  music: 'mini-boss',
  entry: [0.5, -0.25],
  parts: [
    {
      id: 'core',
      role: 'core',
      offset: { x: 0, y: 0 },
      radius: 22,
      hp: BOSS_HEALTH['mini-boss'],
      credits: 110,
      shieldedBy: BULB_IDS,
    },
    ...BULB_ANGLES.map((degrees, index) => ({
      id: BULB_IDS[index],
      role: 'pod' as const,
      offset: bulbOffset(degrees),
      radius: 8,
      hp: 90,
      credits: 8,
    })),
  ],
  phases: [
    {
      untilHp: 0.5,
      invulnerableOnStart: 0,
      scale: 1.2,
      shield: BOSS_SHIELD,
      program: [
        { kind: 'glide', to: [0.5, 0.2], duration: 2.2, shielded: true },
        { kind: 'strafe', amplitude: 0.18, period: 8, duration: 8 },
      ],
      weapons: BULB_IDS.map((part, index) => ({
        part,
        weapon: { pattern: 'sting' as const, every: 2.6, delay: 1 + index * 0.4 },
      })),
      actions: [
        {
          kind: 'spawn',
          enemy: 'hornet',
          count: 4,
          formation: { type: 'chain', spacing: 0.25 },
          movement: { id: 'swoop-left' },
          every: 6,
        },
      ],
    },
    {
      untilHp: 0,
      invulnerableOnStart: 1.5,
      scale: 1.2,
      program: [
        { kind: 'track-player', speed: 55, duration: 3 },
        { kind: 'hold', duration: 1.5, shielded: true },
      ],
      weapons: [
        { part: 'core', weapon: { pattern: 'thorn-fan-7', every: 2, delay: 0.8 } },
        { part: 'core', weapon: { pattern: 'spore-storm', every: 3.4, delay: 1.8 } },
      ],
      actions: [
        {
          kind: 'detach',
          parts: BULB_IDS,
          program: [
            { kind: 'track-player', speed: 75, duration: 2.5 },
            { kind: 'hold', duration: 0.6 },
          ],
          weapons: [{ pattern: 'sting', every: 1.8, delay: 0.6 }],
        },
      ],
    },
  ],
};
