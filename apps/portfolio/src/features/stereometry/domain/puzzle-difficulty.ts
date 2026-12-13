/** Difficulty on a 1…5 scale, read from the length of the shortest known construction. */
export const MAX_PUZZLE_DIFFICULTY = 5;

const MOVES_PER_DIFFICULTY_STEP = 2;
const MOVES_AT_EASIEST = 3;

export function puzzleDifficulty(moves: number): number {
  const steps = Math.ceil((moves - MOVES_AT_EASIEST) / MOVES_PER_DIFFICULTY_STEP);

  return Math.min(MAX_PUZZLE_DIFFICULTY, Math.max(1, steps + 1));
}
