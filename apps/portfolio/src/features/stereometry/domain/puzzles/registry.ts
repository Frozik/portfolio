import type { PuzzleDefinition } from '../types';
import { PUZZLE_1 } from './puzzle-1';
import { PUZZLE_2 } from './puzzle-2';
import { PUZZLE_3 } from './puzzle-3';
import { PUZZLE_4 } from './puzzle-4';
import { PUZZLE_5 } from './puzzle-5';
import { PUZZLE_6 } from './puzzle-6';
import { PUZZLE_7 } from './puzzle-7';
import { PUZZLE_8 } from './puzzle-8';
import { PUZZLE_9 } from './puzzle-9';
import { PUZZLE_10 } from './puzzle-10';
import { PUZZLE_11 } from './puzzle-11';
import { PUZZLE_12 } from './puzzle-12';
import { PUZZLE_13 } from './puzzle-13';
import { PUZZLE_14 } from './puzzle-14';
import { PUZZLE_15 } from './puzzle-15';
import { PUZZLE_16 } from './puzzle-16';
import { PUZZLE_17 } from './puzzle-17';
import { PUZZLE_18 } from './puzzle-18';
import { PUZZLE_19 } from './puzzle-19';
import { PUZZLE_20 } from './puzzle-20';
import { PUZZLE_21 } from './puzzle-21';
import { PUZZLE_22 } from './puzzle-22';
import { PUZZLE_23 } from './puzzle-23';
import { PUZZLE_24 } from './puzzle-24';
import { PUZZLE_25 } from './puzzle-25';
import { PUZZLE_26 } from './puzzle-26';
import { PUZZLE_27 } from './puzzle-27';
import { PUZZLE_28 } from './puzzle-28';
import { PUZZLE_29 } from './puzzle-29';
import { PUZZLE_30 } from './puzzle-30';
import { PUZZLE_31 } from './puzzle-31';
import { PUZZLE_32 } from './puzzle-32';
import { PUZZLE_33 } from './puzzle-33';
import { PUZZLE_34 } from './puzzle-34';
import { PUZZLE_35 } from './puzzle-35';
import { PUZZLE_36 } from './puzzle-36';
import { PUZZLE_37 } from './puzzle-37';

export const PUZZLES: readonly PuzzleDefinition[] = [
  PUZZLE_1,
  PUZZLE_2,
  PUZZLE_3,
  PUZZLE_4,
  PUZZLE_5,
  PUZZLE_6,
  PUZZLE_7,
  PUZZLE_8,
  PUZZLE_9,
  PUZZLE_10,
  PUZZLE_11,
  PUZZLE_12,
  PUZZLE_13,
  PUZZLE_14,
  PUZZLE_15,
  PUZZLE_16,
  PUZZLE_17,
  PUZZLE_18,
  PUZZLE_19,
  PUZZLE_20,
  PUZZLE_21,
  PUZZLE_22,
  PUZZLE_23,
  PUZZLE_24,
  PUZZLE_25,
  PUZZLE_26,
  PUZZLE_27,
  PUZZLE_28,
  PUZZLE_29,
  PUZZLE_30,
  PUZZLE_31,
  PUZZLE_32,
  PUZZLE_33,
  PUZZLE_34,
  PUZZLE_35,
  PUZZLE_36,
  PUZZLE_37,
];

export function getPuzzleById(puzzleId: string | undefined): PuzzleDefinition | undefined {
  if (puzzleId === undefined) {
    return undefined;
  }

  return PUZZLES.find(puzzle => puzzle.id === puzzleId);
}
