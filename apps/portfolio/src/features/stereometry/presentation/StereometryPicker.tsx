import { observer } from 'mobx-react-lite';

import { PAPER_GRID_BACKGROUND_STYLE } from '@frozik/utils/webgpu/paperGrid';
import { useStereometryStore } from '../application/useStereometryStore';
import { groupPuzzlesByBlock } from '../domain/puzzle-block';
import { PUZZLES } from '../domain/puzzles/registry';
import { PuzzleBlockSection } from './components/PuzzleBlockSection';
import { stereometryT } from './translations';

const PUZZLE_GROUPS = groupPuzzlesByBlock(PUZZLES);
const PERCENT = 100;

export const StereometryPicker = observer(() => {
  const store = useStereometryStore();
  const solvedCount = PUZZLES.filter(puzzle => store.isSolved(puzzle.id)).length;

  return (
    <div className="min-h-full" style={PAPER_GRID_BACKGROUND_STYLE}>
      <div className="mx-auto flex max-w-[var(--container-narrow)] flex-col gap-10 px-5 py-10 md:px-10 md:py-14">
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
              {stereometryT.picker.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-landing-fg-dim">
              {stereometryT.picker.subtitle}
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 md:w-56">
            <span className="font-mono text-xs text-landing-fg-faint tabular-nums">
              {stereometryT.picker.progress(solvedCount, PUZZLES.length)}
            </span>
            <div
              className="h-1 overflow-hidden rounded-full bg-white/[0.08]"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={PUZZLES.length}
              aria-valuenow={solvedCount}
            >
              <div
                className="h-full rounded-full bg-landing-accent transition-[width] duration-500"
                style={{ width: `${(solvedCount / PUZZLES.length) * PERCENT}%` }}
              />
            </div>
          </div>
        </header>
        {PUZZLE_GROUPS.map(group => (
          <PuzzleBlockSection key={group.block} group={group} />
        ))}
      </div>
    </div>
  );
});
