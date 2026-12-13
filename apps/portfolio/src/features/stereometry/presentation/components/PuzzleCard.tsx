import { cn } from '@frozik/components/components/cn';
import { Check } from 'lucide-react';
import { memo } from 'react';
import { Link } from 'react-router-dom';

import type { PuzzleDefinition } from '../../domain/types';
import { stereometryT } from '../translations';
import { DifficultyMeter } from './DifficultyMeter';
import { SolutionPreview } from './SolutionPreview';

const SOLVED_ICON_SIZE = 12;
const LEVEL_NUMBER_DIGITS = 2;

/** A level tile: the task as a picture (the answer once solved), its title and difficulty. */
export const PuzzleCard = memo(
  ({
    puzzle,
    number,
    shortName,
    isSolved,
  }: {
    readonly puzzle: PuzzleDefinition;
    readonly number: number;
    readonly shortName: string;
    readonly isSolved: boolean;
  }) => (
    <Link
      to={`/stereometry/${puzzle.id}`}
      data-state={isSolved ? 'solved' : 'open'}
      className={cn(
        'group flex flex-col overflow-hidden rounded-lg border bg-white/[0.015]',
        'transition-[border-color,transform,box-shadow] duration-200',
        'hover:-translate-y-0.5 hover:shadow-[0_8px_32px_-12px_rgb(0_0_0/0.8)]',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-landing-accent',
        isSolved
          ? 'border-landing-green/25 hover:border-landing-green/50'
          : 'border-white/[0.07] hover:border-landing-accent/45'
      )}
    >
      <div className="relative aspect-[4/3] w-full">
        <SolutionPreview
          puzzle={puzzle}
          reveal={isSolved ? 'solution' : 'task'}
          label={stereometryT.solutionImageAlt}
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <span className="absolute top-3 left-3 font-mono text-[11px] tracking-wider text-landing-fg-faint">
          {String(number).padStart(LEVEL_NUMBER_DIGITS, '0')}
        </span>
        {isSolved && (
          <span
            className="absolute top-2.5 right-2.5 flex size-5 items-center justify-center rounded-full bg-landing-green/15 text-landing-green"
            title={stereometryT.picker.solved}
            aria-label={stereometryT.picker.solved}
          >
            <Check size={SOLVED_ICON_SIZE} strokeWidth={3} />
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 border-t border-white/[0.06] bg-[#0b0e13]/90 px-4 py-3">
        <h3 className="line-clamp-2 text-[15px] leading-snug font-medium tracking-tight text-landing-fg">
          {shortName}
        </h3>
        <DifficultyMeter
          moves={puzzle.moves}
          label={stereometryT.picker.difficulty(puzzle.moves)}
          movesLabel={stereometryT.picker.moves(puzzle.moves)}
        />
      </div>
    </Link>
  )
);
