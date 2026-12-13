import { cn } from '@frozik/components/components/cn';
import { memo } from 'react';
import { useEventCallback } from 'usehooks-ts';

import type { SudokuDifficulty } from '../../domain/types';
import { sudokuT } from '../translations';
import type { DifficultyLevel } from './DifficultyPreview';
import { DifficultyPreview } from './DifficultyPreview';

export interface DifficultyOption {
  readonly value: SudokuDifficulty;
  readonly label: string;
  readonly hint: string;
  readonly level: DifficultyLevel;
}

const LEVEL_PAD_SIZE = 2;
/** One bar per difficulty step, each a little taller than the one before. */
const BAR_HEIGHTS = ['h-1.5', 'h-2', 'h-2.5', 'h-3'] as const;

export const DifficultyPicker = memo(
  ({
    options,
    onSelect,
  }: {
    readonly options: readonly DifficultyOption[];
    readonly onSelect: (value: SudokuDifficulty) => void;
  }) => (
    <div className="mx-auto flex min-h-full w-full max-w-[var(--container-narrow)] flex-col justify-center gap-8 px-5 py-10 md:gap-10 md:px-10 md:py-14">
      <header className="max-w-xl">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
          {sudokuT.picker.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-landing-fg-dim">
          {sudokuT.picker.subtitle}
        </p>
      </header>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {options.map(option => (
          <DifficultyCard key={option.value} option={option} onSelect={onSelect} />
        ))}
      </div>
    </div>
  )
);

const DifficultyCard = memo(
  ({
    option,
    onSelect,
  }: {
    readonly option: DifficultyOption;
    readonly onSelect: (value: SudokuDifficulty) => void;
  }) => {
    const handleClick = useEventCallback(() => onSelect(option.value));

    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={option.label}
        data-difficulty={option.value}
        className={cn(
          'group flex flex-col overflow-hidden rounded-[2px] border border-landing-border bg-landing-bg-card text-left',
          'transition-[border-color,transform,box-shadow] duration-200',
          'hover:-translate-y-1 hover:border-landing-accent/40 hover:shadow-[0_8px_32px_-12px_rgb(0_0_0/0.8)]',
          'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-landing-accent',
          'active:translate-y-0'
        )}
      >
        <div className="relative aspect-square w-full bg-landing-bg-elev p-[18%] sm:p-[20%]">
          <DifficultyPreview level={option.level} />
          <div
            aria-hidden
            className="thumb-corners pointer-events-none absolute inset-[10px] opacity-50 transition-[opacity,inset] duration-300 group-hover:inset-[8px] group-hover:opacity-100"
          />
        </div>
        <div className="flex flex-1 flex-col gap-2 border-t border-landing-border p-4 md:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] tracking-wider text-landing-accent md:text-[11px]">
              {String(option.level).padStart(LEVEL_PAD_SIZE, '0')}
            </span>
            <DifficultyBars level={option.level} />
          </div>
          <h2 className="text-[18px] font-medium tracking-tight text-landing-fg md:text-[20px]">
            {option.label}
          </h2>
          <p className="text-[13px] font-light leading-[1.5] text-landing-fg-dim">{option.hint}</p>
        </div>
      </button>
    );
  }
);

const DifficultyBars = memo(({ level }: { readonly level: DifficultyLevel }) => (
  <div className="flex items-end gap-[3px]" aria-hidden>
    {BAR_HEIGHTS.map((height, index) => (
      <span
        key={height}
        className={cn(
          'w-[3px] rounded-full',
          height,
          index < level ? 'bg-landing-accent' : 'bg-white/12'
        )}
      />
    ))}
  </div>
));
