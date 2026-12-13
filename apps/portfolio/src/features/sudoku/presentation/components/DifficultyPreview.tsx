import { range } from 'lodash-es';
import { memo } from 'react';

export type DifficultyLevel = 1 | 2 | 3 | 4;

const BOX = 3;
const SIDE = BOX * BOX;
const CELL = 10;
const BOARD = SIDE * CELL;
const CENTER_CELL = (SIDE * SIDE - 1) / 2;
const LAST_CELL = SIDE * SIDE - 1;
const PAIR_STRIDE = 17;
const PAIR_OFFSET = 5;
const DIGIT_BASELINE = 0.72;
const DIGIT_LABELS = [5, 3, 8, 1, 9, 4, 7, 2, 6] as const;
const GIVEN_PAIRS: Readonly<Record<DifficultyLevel, number>> = { 1: 19, 2: 15, 3: 13, 4: 11 };

/** A solved grid: shifted rows keep every row, column and box a permutation of the digits. */
const digitAt = (row: number, column: number) =>
  DIGIT_LABELS[((row % BOX) * BOX + Math.floor(row / BOX) + column) % SIDE];

/**
 * Symmetric pairs of givens in a fixed shuffled order, so a harder board keeps a subset of an
 * easier one, the way a real puzzle loses clues.
 */
const PAIR_ORDER = range(CENTER_CELL).map(
  index => (index * PAIR_STRIDE + PAIR_OFFSET) % CENTER_CELL
);

const givensOf = (level: DifficultyLevel): readonly number[] =>
  PAIR_ORDER.slice(0, GIVEN_PAIRS[level]).flatMap(cell => [cell, LAST_CELL - cell]);

const LINES = range(1, SIDE).map(index => ({
  index,
  offset: index * CELL,
  thick: index % BOX === 0,
}));

/** A miniature board whose density of givens shows the difficulty at a glance. */
export const DifficultyPreview = memo(({ level }: { readonly level: DifficultyLevel }) => (
  <svg viewBox={`0 0 ${BOARD} ${BOARD}`} className="size-full" aria-hidden>
    <rect
      width={BOARD}
      height={BOARD}
      className="fill-none stroke-landing-fg-faint"
      strokeWidth={1}
    />
    {LINES.map(({ index, offset, thick }) => (
      <g
        key={index}
        className={thick ? 'stroke-landing-fg-faint' : 'stroke-landing-border'}
        strokeWidth={thick ? 0.6 : 0.3}
      >
        <line x1={offset} y1={0} x2={offset} y2={BOARD} />
        <line x1={0} y1={offset} x2={BOARD} y2={offset} />
      </g>
    ))}
    {givensOf(level).map(cell => {
      const row = Math.floor(cell / SIDE);
      const column = cell % SIDE;
      return (
        <text
          key={cell}
          x={(column + 0.5) * CELL}
          y={(row + DIGIT_BASELINE) * CELL}
          textAnchor="middle"
          className="fill-landing-fg-dim font-mono text-[6.5px] transition-colors group-hover:fill-landing-fg"
        >
          {digitAt(row, column)}
        </text>
      );
    })}
  </svg>
));
