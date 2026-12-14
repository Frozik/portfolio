import { cn } from '@frozik/components/components/cn';
import { isEmpty, isNil } from 'lodash-es';
import { observer } from 'mobx-react-lite';
import type { PointerEvent } from 'react';
import { useEventCallback } from 'usehooks-ts';

import { canPlaceValue, cellAt } from '../../domain/services';
import type { IField, ITool } from '../../domain/types';
import { ECellStatus, EFieldType } from '../../domain/types';

/** A tap leaves no pointer to follow, so the crosshair would stick on the last tapped cell. */
const MOUSE_POINTER = 'mouse';

/** Board tints are mixed into the card colour so the grid lines behind the cells never show through. */
const PLACEABLE_CELL_CLASS =
  'bg-[color-mix(in_oklab,var(--color-landing-green)_7%,var(--color-landing-bg-card))]';
const CROSSHAIR_CELL_CLASS =
  'bg-[color-mix(in_oklab,var(--color-landing-accent)_6%,var(--color-landing-bg-card))]';
const HOVERED_CELL_CLASS =
  'hover:bg-[color-mix(in_oklab,var(--color-landing-accent)_14%,var(--color-landing-bg-card))]';
const HIGHLIGHTED_CELL_CLASS =
  'bg-[color-mix(in_oklab,var(--color-landing-yellow)_12%,var(--color-landing-bg-card))] font-semibold text-landing-yellow';
const WRONG_CELL_CLASS =
  'bg-[color-mix(in_oklab,var(--color-landing-red)_14%,var(--color-landing-bg-card))] text-landing-red';

export const FieldCell = observer(
  ({
    field,
    groupRow,
    groupColumn,
    cellRow,
    cellColumn,
    cellSize,
    selectedCell,
    tool,
    onOverCell,
    onClickCell,
  }: {
    readonly field: IField;
    readonly groupRow: number;
    readonly groupColumn: number;
    readonly cellRow: number;
    readonly cellColumn: number;
    readonly cellSize: number;
    readonly selectedCell: { readonly row: number; readonly column: number } | undefined;
    readonly tool: ITool;
    readonly onOverCell: (row: number, column: number) => void;
    readonly onClickCell: (row: number, column: number) => void;
  }) => {
    const globalRow = groupRow * field.size + cellRow;
    const globalColumn = groupColumn * field.size + cellColumn;
    const { type, value, notes, status } = cellAt(field, globalRow, globalColumn);

    const hasValue = !isNil(value);
    const hasNotes = !isEmpty(notes);
    const noteSize = Math.floor(cellSize / field.size);
    const showsNotes = !hasValue && hasNotes;

    const handlePointerOver = useEventCallback((event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === MOUSE_POINTER) {
        onOverCell(globalRow, globalColumn);
      }
    });
    const handleClick = useEventCallback(() => onClickCell(globalRow, globalColumn));

    const isFixed = type === EFieldType.Fixed;
    const isWrong = status === ECellStatus.Wrong;
    const isHighlighted = hasValue && value === tool.value;
    const isPlaceable =
      tool.mode === 'pen' &&
      !isNil(tool.value) &&
      canPlaceValue(field, globalRow, globalColumn, tool.value);
    const isRowOrColumnHovered =
      selectedCell?.row === globalRow || selectedCell?.column === globalColumn;

    return (
      <div
        className={cn(
          // `min-w-0 min-h-0 overflow-hidden leading-none` keep a filled cell inside its
          // track; otherwise its line box overlaps the neighbour and steals its clicks.
          'flex min-h-0 min-w-0 overflow-hidden bg-landing-bg-card leading-none transition-colors',
          isRowOrColumnHovered && CROSSHAIR_CELL_CLASS,
          isFixed
            ? 'cursor-not-allowed font-medium text-landing-fg-dim'
            : cn('cursor-pointer font-light text-landing-accent', HOVERED_CELL_CLASS),
          isPlaceable && PLACEABLE_CELL_CLASS,
          hasValue && 'items-center justify-center',
          showsNotes && 'grid place-items-center text-landing-fg-faint',
          isHighlighted && HIGHLIGHTED_CELL_CLASS,
          isWrong && WRONG_CELL_CLASS
        )}
        style={{
          fontSize: `${showsNotes ? noteSize : cellSize}px`,
          gridColumn: cellColumn + 1,
          gridRow: cellRow + 1,
          ...(showsNotes
            ? {
                gridTemplateColumns: `repeat(${field.size}, ${noteSize}px)`,
                gridTemplateRows: `repeat(${field.size}, ${noteSize}px)`,
              }
            : {}),
        }}
        onPointerOver={handlePointerOver}
        onClick={handleClick}
      >
        {hasValue
          ? value
          : showsNotes &&
            notes.map(noteValue => {
              const noteIndex = noteValue - 1;
              return (
                <div
                  key={noteValue}
                  className={cn(noteValue === tool.value && 'font-semibold text-landing-yellow')}
                  style={{
                    gridColumn: (noteIndex % field.size) + 1,
                    gridRow: Math.floor(noteIndex / field.size) + 1,
                  }}
                >
                  {noteValue}
                </div>
              );
            })}
      </div>
    );
  }
);
