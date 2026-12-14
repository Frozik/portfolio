import { cn } from '@frozik/components/components/cn';
import { observer } from 'mobx-react-lite';
import type React from 'react';
import { useMemo, useRef, useState } from 'react';
import { useEventCallback, useResizeObserver } from 'usehooks-ts';
import { puzzleSolved } from '../../domain/services';
import type { IField, ITool, ToolMode } from '../../domain/types';
import { FIELD_CONTROLS_MARGIN_PX, FIELD_GAP_PX, FIELD_GROUP_GAP_PX } from '../layout-constants';
import { FieldControls } from './FieldControls';
import { FieldGroups } from './FieldGroups';
import { SolvedDialog } from './SolvedDialog';

const CONTROL_LINES = 2;
const FRAME_CLASS =
  'bg-[color-mix(in_oklab,var(--color-landing-fg-faint)_55%,var(--color-landing-bg))]';
const SOLVED_FRAME_CLASS =
  'bg-[color-mix(in_oklab,var(--color-landing-green)_70%,var(--color-landing-bg))]';

export const SudokuField = observer(
  ({
    field,
    tool,
    hasHistory,
    onRestorePreviousState,
    onClickCell,
    onSelectToolValue,
    onSelectToolMode,
    onMarkField,
    onExitGame,
    onRestartGame,
  }: {
    readonly field: IField;
    readonly tool: ITool;
    readonly hasHistory: boolean;
    readonly onRestorePreviousState: VoidFunction;
    readonly onClickCell: (row: number, column: number) => void;
    readonly onSelectToolValue: (value: number) => void;
    readonly onSelectToolMode: (mode: ToolMode) => void;
    readonly onMarkField: VoidFunction;
    readonly onExitGame: VoidFunction;
    readonly onRestartGame: VoidFunction;
  }) => {
    const ref = useRef<HTMLDivElement>(null);
    const { width = 0, height = 0 } = useResizeObserver({
      ref: ref as React.RefObject<HTMLElement>,
      box: 'border-box',
    });

    const totalGap =
      (field.size - 1) * field.size * FIELD_GROUP_GAP_PX + (field.size + 1) * FIELD_GAP_PX;
    const controlsGap = FIELD_CONTROLS_MARGIN_PX + (CONTROL_LINES + 1) * FIELD_GAP_PX;

    const cellWidth = width - totalGap;
    const cellHeight = height - totalGap - controlsGap;

    // Before the first ResizeObserver report the container measures 0; `<svg>` rejects negative sizes.
    const cellSize = Math.max(
      0,
      Math.floor(
        Math.min(cellWidth / field.size ** 2, cellHeight / (field.size ** 2 + CONTROL_LINES))
      )
    );
    const groupSize = cellSize * field.size + (field.size - 1) * FIELD_GROUP_GAP_PX;
    const size = cellSize * field.size ** 2 + totalGap;

    const fieldGridStyle = useMemo(
      () => ({
        gridTemplateColumns: `repeat(${field.size}, ${groupSize}px)`,
        gridTemplateRows: `repeat(${field.size}, ${groupSize}px)`,
        maxWidth: `${size}px`,
        maxHeight: `${size}px`,
      }),
      [field.size, groupSize, size]
    );

    const groupGridStyle = useMemo(
      () => ({
        gridTemplateColumns: `repeat(${field.size}, ${cellSize}px)`,
        gridTemplateRows: `repeat(${field.size}, ${cellSize}px)`,
      }),
      [field.size, cellSize]
    );

    const [selectedCell, setSelectedCell] = useState<{ row: number; column: number } | undefined>(
      undefined
    );

    const handleOverCell = useEventCallback((row: number, column: number) =>
      setSelectedCell({ row, column })
    );
    const handleOutCell = useEventCallback(() => setSelectedCell(undefined));

    const completed = puzzleSolved(field);
    const [wasCompleted, setWasCompleted] = useState(completed);
    const [celebrating, setCelebrating] = useState(false);
    if (completed !== wasCompleted) {
      setWasCompleted(completed);
      setCelebrating(completed);
    }
    const handleStay = useEventCallback(() => setCelebrating(false));

    return (
      <div
        ref={ref}
        data-state={completed ? 'solved' : 'open'}
        className="flex size-full flex-col items-center justify-center"
      >
        <div
          className={cn(
            'inline-grid select-none gap-1 overflow-hidden rounded-[2px] p-1 transition-colors duration-500',
            'shadow-[0_8px_32px_-12px_rgb(0_0_0/0.8)]',
            completed ? SOLVED_FRAME_CLASS : FRAME_CLASS
          )}
          style={fieldGridStyle}
          onPointerLeave={handleOutCell}
        >
          <FieldGroups
            field={field}
            groupGridStyle={groupGridStyle}
            cellSize={cellSize}
            selectedCell={selectedCell}
            tool={tool}
            onOverCell={handleOverCell}
            onClickCell={onClickCell}
          />
        </div>
        <FieldControls
          field={field}
          cellSize={cellSize}
          tool={tool}
          hasHistory={hasHistory}
          onRestorePreviousState={onRestorePreviousState}
          onSelectToolValue={onSelectToolValue}
          onSelectToolMode={onSelectToolMode}
          onMarkField={onMarkField}
          onExitGame={onExitGame}
          onRestartGame={onRestartGame}
        />
        <SolvedDialog open={celebrating} onStay={handleStay} onPickAnother={onExitGame} />
      </div>
    );
  }
);
