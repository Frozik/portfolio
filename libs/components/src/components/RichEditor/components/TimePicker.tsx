import { assertNever } from '@frozik/utils/assert/assertNever';
import type { ETimeResolution } from '@frozik/utils/date/constants';
import { ETimeResolution as Resolution } from '@frozik/utils/date/constants';
import { isNil } from 'lodash-es';
import type { KeyboardEvent, MouseEvent } from 'react';
import { memo, useEffect, useRef, useState } from 'react';
import type { Temporal } from 'temporal-polyfill';

import { useEventCallback } from 'usehooks-ts';
import type { ICalendarAriaLabels, TLeaveDirection } from '../defs';
import type { TTimeUnit } from '../time-units';
import {
  UNIT_SEPARATOR,
  UNIT_WIDTH,
  editUnitText,
  stepUnit,
  typeIntoUnit,
  unitsOf,
} from '../time-units';
import { TimeUnit } from './TimeUnit';
import styles from '../styles.module.css';

const SHIFT_STEP = 10;

type TCaretPlace = 'start' | 'end';

interface IDraft {
  readonly unit: TTimeUnit;
  /** The digits typed so far while the unit is incomplete; a complete unit shows its value. */
  readonly digits: string | undefined;
  readonly caret: number;
}

function labelsOf(
  unit: TTimeUnit,
  ariaLabels: ICalendarAriaLabels
): { readonly label: string; readonly increase: string; readonly decrease: string } {
  switch (unit) {
    case 'hour':
      return {
        label: ariaLabels.hours,
        increase: ariaLabels.increaseHours,
        decrease: ariaLabels.decreaseHours,
      };
    case 'minute':
      return {
        label: ariaLabels.minutes,
        increase: ariaLabels.increaseMinutes,
        decrease: ariaLabels.decreaseMinutes,
      };
    case 'second':
      return {
        label: ariaLabels.seconds,
        increase: ariaLabels.increaseSeconds,
        decrease: ariaLabels.decreaseSeconds,
      };
    case 'millisecond':
      return {
        label: ariaLabels.milliseconds,
        increase: ariaLabels.increaseMilliseconds,
        decrease: ariaLabels.decreaseMilliseconds,
      };
    case 'microsecond':
      return {
        label: ariaLabels.microseconds,
        increase: ariaLabels.increaseMicroseconds,
        decrease: ariaLabels.decreaseMicroseconds,
      };
    case 'nanosecond':
      return {
        label: ariaLabels.nanoseconds,
        increase: ariaLabels.increaseNanoseconds,
        decrease: ariaLabels.decreaseNanoseconds,
      };
    default:
      return assertNever(unit);
  }
}

function isCaretAt(input: HTMLInputElement, position: number): boolean {
  return input.selectionStart === position && input.selectionEnd === position;
}

export const TimePicker = memo(
  ({
    time,
    resolution = Resolution.Minutes,
    focusRequest,
    onTimeChange,
    onLeave,
    onReturnToField,
    ariaLabels,
  }: {
    readonly time: Temporal.PlainTime;
    readonly resolution?: ETimeResolution;
    /** Bumped by the owner to move the keyboard onto the active unit. */
    readonly focusRequest: number;
    readonly onTimeChange: (time: Temporal.PlainTime) => void;
    readonly onLeave: (direction: TLeaveDirection) => void;
    readonly onReturnToField: () => void;
    readonly ariaLabels: ICalendarAriaLabels;
  }) => {
    const units = unitsOf(resolution);
    const [activeUnit, setActiveUnit] = useState<TTimeUnit>('hour');
    const activeUnitRef = useRef<HTMLInputElement>(null);
    const followActiveUnitRef = useRef<TCaretPlace | undefined>(undefined);
    const [draft, setDraft] = useState<IDraft | undefined>(undefined);

    useEffect(() => {
      if (focusRequest > 0) {
        activeUnitRef.current?.focus();
      }
    }, [focusRequest]);

    // An arrow moved the active unit; the keyboard follows it once it is rendered, the caret
    // on the side it came from.
    useEffect(() => {
      const caret = followActiveUnitRef.current;
      followActiveUnitRef.current = undefined;
      const input = activeUnitRef.current;
      if (isNil(caret) || isNil(input)) {
        return;
      }
      input.focus();
      if (caret === 'start') {
        input.setSelectionRange(0, 0);
      }
    });

    // The field keeps focus (and the popover stays open) while the spinners are clicked.
    const handleMouseDown = useEventCallback((event: MouseEvent) => {
      event.preventDefault();
    });

    const moveTo = useEventCallback((unit: TTimeUnit, caret: TCaretPlace = 'end') => {
      followActiveUnitRef.current = caret;
      setActiveUnit(unit);
    });

    /** A unit at zero is entered empty, ready for the digits; left untouched it shows its zeros again. */
    const handleActivate = useEventCallback((unit: TTimeUnit) => {
      setDraft(time[unit] === 0 ? { unit, digits: '', caret: 0 } : undefined);
      setActiveUnit(unit);
    });

    const handleDeactivate = useEventCallback((unit: TTimeUnit) => {
      setDraft(previous => (previous?.unit === unit ? undefined : previous));
    });

    const handleStep = useEventCallback((unit: TTimeUnit, diff: number) => {
      setDraft(undefined);
      onTimeChange(stepUnit(time, unit, diff));
    });

    /** A unit filled up to the caret at its end hands the keyboard to the next one. */
    const handleInput = useEventCallback((unit: TTimeUnit, text: string, caret: number) => {
      const edit = editUnitText(text, caret, unit);
      const typed = typeIntoUnit(time, unit, edit.digits);
      const next = units[units.indexOf(unit) + 1];
      const atEnd = edit.caret === edit.digits.length;
      const handsOn = typed.complete && atEnd && next !== undefined;
      // A complete unit shows its padded value: "7" in the minutes is "07", the caret after it.
      setDraft(
        handsOn
          ? undefined
          : {
              unit,
              digits: typed.complete ? undefined : edit.digits,
              caret: typed.complete && atEnd ? UNIT_WIDTH[unit] : edit.caret,
            }
      );
      onTimeChange(typed.time);
      if (handsOn) {
        moveTo(next);
      }
    });

    const handleKeyDown = useEventCallback(
      (event: KeyboardEvent<HTMLInputElement>, unit: TTimeUnit) => {
        const index = units.indexOf(unit);

        switch (event.key) {
          case 'ArrowUp':
            event.preventDefault();
            handleStep(unit, event.shiftKey ? SHIFT_STEP : 1);
            return;
          case 'ArrowDown':
            event.preventDefault();
            handleStep(unit, event.shiftKey ? -SHIFT_STEP : -1);
            return;
          case 'ArrowLeft': {
            const previous = units[index - 1];
            if (isCaretAt(event.currentTarget, 0) && !isNil(previous)) {
              event.preventDefault();
              moveTo(previous, 'end');
            }
            return;
          }
          case 'ArrowRight': {
            const next = units[index + 1];
            if (isCaretAt(event.currentTarget, event.currentTarget.value.length) && !isNil(next)) {
              event.preventDefault();
              moveTo(next, 'start');
            }
            return;
          }
          case 'Tab': {
            event.preventDefault();
            const neighbour = units[event.shiftKey ? index - 1 : index + 1];
            if (isNil(neighbour)) {
              onLeave(event.shiftKey ? 'backward' : 'forward');
            } else {
              moveTo(neighbour);
            }
            return;
          }
          case 'Enter':
            event.preventDefault();
            moveTo(units[(index + 1) % units.length]);
            return;
          case 'Escape':
            event.preventDefault();
            onReturnToField();
            return;
          default:
            return;
        }
      }
    );

    return (
      <fieldset
        className={styles.timePicker}
        onMouseDown={handleMouseDown}
        aria-label={ariaLabels.time}
      >
        <span className={styles.paneKicker} aria-hidden="true">
          {ariaLabels.time}
        </span>
        <div className={styles.timePickerUnits}>
          {units.map(unit => (
            <TimeUnit
              key={unit}
              ref={unit === activeUnit ? activeUnitRef : undefined}
              unit={unit}
              time={time}
              active={unit === activeUnit}
              draft={draft?.unit === unit ? draft.digits : undefined}
              caret={draft?.unit === unit ? draft.caret : undefined}
              separator={UNIT_SEPARATOR[unit]}
              onStep={handleStep}
              onKeyDown={handleKeyDown}
              onActivate={handleActivate}
              onDeactivate={handleDeactivate}
              onInput={handleInput}
              {...labelsOf(unit, ariaLabels)}
            />
          ))}
        </div>
      </fieldset>
    );
  }
);
