import { Box, CircleDot, Pentagon, Slash, SquareDashed } from 'lucide-react';
import { observer } from 'mobx-react-lite';

import { useStereometryStore } from '../../application/useStereometryStore';
import type { PuzzleBlockGroup } from '../../domain/puzzle-block';
import { PUZZLES } from '../../domain/puzzles/registry';
import type { PuzzleBlock } from '../../domain/types';
import { stereometryT } from '../translations';
import { PuzzleCard } from './PuzzleCard';

const BLOCK_ICON_SIZE = 16;

const BLOCK_ICONS: Readonly<Record<PuzzleBlock, typeof CircleDot>> = {
  projection: SquareDashed,
  point: CircleDot,
  line: Slash,
  section: Pentagon,
  condition: Box,
};

type PuzzleTranslation = { readonly shortName: string };

/** One block of the catalogue: its heading with progress, then its levels from easy to hard. */
export const PuzzleBlockSection = observer(({ group }: { readonly group: PuzzleBlockGroup }) => {
  const store = useStereometryStore();
  const puzzleTranslations: Readonly<Record<string, PuzzleTranslation>> = stereometryT.puzzles;
  const { title, hint } = stereometryT.blocks[group.block];
  const Icon = BLOCK_ICONS[group.block];
  const solvedCount = group.puzzles.filter(puzzle => store.isSolved(puzzle.id)).length;

  return (
    <section aria-labelledby={`block-${group.block}`} data-block={group.block}>
      <header className="mb-4 flex items-center gap-3">
        <span className="flex size-8 items-center justify-center rounded-md border border-white/[0.08] bg-[#0b0e13]/85 text-landing-accent">
          <Icon size={BLOCK_ICON_SIZE} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`block-${group.block}`} className="text-lg font-semibold tracking-tight">
            {title}
          </h2>
          <p className="truncate text-sm text-landing-fg-dim">{hint}</p>
        </div>
        <span className="font-mono text-xs text-landing-fg-faint tabular-nums">
          {solvedCount}/{group.puzzles.length}
        </span>
      </header>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {group.puzzles.map(puzzle => {
          const translation = puzzleTranslations[puzzle.id];
          if (translation === undefined) {
            return null;
          }
          return (
            <PuzzleCard
              key={puzzle.id}
              puzzle={puzzle}
              number={PUZZLES.indexOf(puzzle) + 1}
              shortName={translation.shortName}
              isSolved={store.isSolved(puzzle.id)}
            />
          );
        })}
      </div>
    </section>
  );
});
