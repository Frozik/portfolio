import { describe, expect, it } from 'vitest';

import { createRandom } from './random';

describe('createRandom', () => {
  it('repeats the same sequence for the same seed', () => {
    const first = createRandom(42);
    const second = createRandom(42);
    expect([first.next(), first.int(1, 6), first.chance(0.5)]).toEqual([
      second.next(),
      second.int(1, 6),
      second.chance(0.5),
    ]);
  });

  it('keeps integers inside their inclusive bounds', () => {
    const random = createRandom('bounds');
    const values = Array.from({ length: 200 }, () => random.int(3, 5));
    expect(new Set(values)).toEqual(new Set([3, 4, 5]));
  });
});
