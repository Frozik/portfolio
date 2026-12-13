import type { PuzzleBlock, PuzzleDefinition } from './types';

const PUZZLE_BLOCK_ORDER: readonly PuzzleBlock[] = [
  'projection',
  'point',
  'line',
  'section',
  'condition',
];

export interface PuzzleBlockGroup {
  readonly block: PuzzleBlock;
  readonly puzzles: readonly PuzzleDefinition[];
}

/** Puzzles grouped by block, in chapter order; each group keeps the catalogue's own order. */
export function groupPuzzlesByBlock(
  puzzles: readonly PuzzleDefinition[]
): readonly PuzzleBlockGroup[] {
  return PUZZLE_BLOCK_ORDER.map(block => ({
    block,
    puzzles: puzzles.filter(puzzle => puzzle.block === block),
  })).filter(group => group.puzzles.length > 0);
}
