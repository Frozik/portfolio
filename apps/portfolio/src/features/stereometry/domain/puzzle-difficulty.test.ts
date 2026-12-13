import { describe, expect, it } from 'vitest';

import { MAX_PUZZLE_DIFFICULTY, puzzleDifficulty } from './puzzle-difficulty';

describe('puzzleDifficulty', () => {
  it('rises one step for every two extra moves', () => {
    expect([3, 4, 5, 6, 7, 8, 9].map(puzzleDifficulty)).toEqual([1, 2, 2, 3, 3, 4, 4]);
  });

  it('stays within the scale for very short and very long constructions', () => {
    expect(puzzleDifficulty(1)).toBe(1);
    expect(puzzleDifficulty(20)).toBe(MAX_PUZZLE_DIFFICULTY);
  });
});
