import { cn } from '@frozik/components/components/cn';
import { memo } from 'react';

import { puzzleDifficulty } from '../../domain/puzzle-difficulty';

/** One bar per difficulty step, each a little taller than the one before. */
const BAR_HEIGHTS = ['h-1.5', 'h-2', 'h-2.5', 'h-3', 'h-3.5'] as const;

/** Rising bars filled up to the level's difficulty, with the move count beside them. */
export const DifficultyMeter = memo(
  ({
    moves,
    label,
    movesLabel,
  }: {
    readonly moves: number;
    readonly label: string;
    readonly movesLabel: string;
  }) => {
    const difficulty = puzzleDifficulty(moves);

    return (
      <div
        className="mt-auto flex items-center gap-2"
        data-difficulty={difficulty}
        title={label}
        aria-label={label}
      >
        <div className="flex items-end gap-[3px]" aria-hidden>
          {BAR_HEIGHTS.map((height, index) => (
            <span
              key={height}
              className={cn(
                'w-[3px] rounded-full',
                height,
                index < difficulty ? 'bg-landing-accent' : 'bg-white/12'
              )}
            />
          ))}
        </div>
        <span className="text-xs text-landing-fg-faint">{movesLabel}</span>
      </div>
    );
  }
);
