import { describe, expect, it } from 'vitest';

import { groupPuzzlesByBlock } from './puzzle-block';
import type { PuzzleBlock, PuzzleDefinition } from './types';

const puzzle = (id: string, block: PuzzleBlock): PuzzleDefinition => ({
  id,
  block,
  moves: 3,
  input: { figures: [] },
  expected: {},
});

describe('groupPuzzlesByBlock', () => {
  it('orders the chapters projection → point → line → section → condition, keeping the catalogue order inside each', () => {
    const groups = groupPuzzlesByBlock([
      puzzle('a', 'condition'),
      puzzle('b', 'point'),
      puzzle('c', 'section'),
      puzzle('d', 'projection'),
      puzzle('e', 'line'),
      puzzle('f', 'point'),
    ]);

    expect(groups.map(group => [group.block, group.puzzles.map(item => item.id)])).toEqual([
      ['projection', ['d']],
      ['point', ['b', 'f']],
      ['line', ['e']],
      ['section', ['c']],
      ['condition', ['a']],
    ]);
  });

  it('leaves out a chapter with no puzzles', () => {
    expect(groupPuzzlesByBlock([puzzle('a', 'line')]).map(group => group.block)).toEqual(['line']);
  });
});
