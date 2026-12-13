import type { WaveDefinition } from '../../level/level-definition';

const FLOCK_SIZE = 6;
const FLOCK_SPACING = 0.26;
/** Every this many flocks a pair of raiders comes in with them. */
const RAIDER_EVERY = 3;

/**
 * Earth's light traffic between the level's own waves: flocks of swifts from `from` to `to`, one
 * every `step`, swinging in from either side in turn, and raider pairs among them if `raiders`.
 */
export function earthFlocks(
  from: number,
  to: number,
  step: number,
  raiders: boolean
): readonly WaveDefinition[] {
  const waves: WaveDefinition[] = [];
  for (let index = 0, at = from; at <= to; index++, at += step) {
    waves.push({
      id: `swifts-${index}`,
      trigger: { at },
      enemy: 'swift',
      count: FLOCK_SIZE,
      formation: { type: 'chain', spacing: FLOCK_SPACING },
      movement: { id: 'arc-sweep', mirror: index % 2 === 1 },
      flock: true,
    });
    if (raiders && index % RAIDER_EVERY === 1) {
      waves.push({
        id: `raiders-${index}`,
        trigger: { at },
        enemy: 'raider',
        count: 2,
        formation: { type: 'pair' },
      });
    }
  }
  return waves;
}
