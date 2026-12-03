import { isNil } from 'lodash-es';
import type { ChangeEvent, FocusEvent, KeyboardEvent, Ref } from 'react';
import { memo, useCallback, useLayoutEffect, useRef } from 'react';
import type { Temporal } from 'temporal-polyfill';
import { useEventCallback } from 'usehooks-ts';

import type { TTimeUnit } from '../time-units';
import { UNIT_MAX, UNIT_WIDTH, formatUnit } from '../time-units';
import { ChevronIcon } from './icons';
import { useHoldRepeat } from './use-hold-repeat';
import { useUnitScrub } from './use-unit-scrub';
import styles from '../styles.module.css';

const NARROW_WIDTH = 2;

function focus(target: HTMLElement): void {
  target.focus();
}

/** The caret stands after the value, where the next digit goes. */
function caretToEnd(input: HTMLInputElement): void {
  input.setSelectionRange(input.value.length, input.value.length);
}

/** One spinner: chevrons, a value to type into, and a value to drag up or down. */
export const TimeUnit = memo(
  ({
    ref,
    unit,
    time,
    active,
    draft,
    caret,
    separator,
    onStep,
    onKeyDown,
    onActivate,
    onDeactivate,
    onInput,
    label,
    increase,
    decrease,
  }: {
    readonly ref?: Ref<HTMLInputElement>;
    readonly unit: TTimeUnit;
    readonly time: Temporal.PlainTime;
    readonly active: boolean;
    /** The digits typed so far, shown instead of the value until the unit is complete. */
    readonly draft: string | undefined;
    /** Where the caret stays after an edit; a re-rendered value would otherwise throw it to the end. */
    readonly caret: number | undefined;
    readonly separator: string | undefined;
    readonly onStep: (unit: TTimeUnit, diff: number) => void;
    readonly onKeyDown: (event: KeyboardEvent<HTMLInputElement>, unit: TTimeUnit) => void;
    readonly onActivate: (unit: TTimeUnit) => void;
    readonly onDeactivate: (unit: TTimeUnit) => void;
    readonly onInput: (unit: TTimeUnit, text: string, caret: number) => void;
    readonly label: string;
    readonly increase: string;
    readonly decrease: string;
  }) => {
    const holdUp = useHoldRepeat(() => onStep(unit, 1));
    const holdDown = useHoldRepeat(() => onStep(unit, -1));
    const scrub = useUnitScrub(UNIT_MAX[unit] + 1, steps => onStep(unit, steps), focus);
    const handleKeyDown = useEventCallback((event: KeyboardEvent<HTMLInputElement>) =>
      onKeyDown(event, unit)
    );
    const handleFocus = useEventCallback((event: FocusEvent<HTMLInputElement>) => {
      caretToEnd(event.currentTarget);
      onActivate(unit);
    });
    const handleBlur = useEventCallback(() => onDeactivate(unit));
    const handleChange = useEventCallback((event: ChangeEvent<HTMLInputElement>) => {
      const input = event.currentTarget;
      onInput(unit, input.value, input.selectionStart ?? input.value.length);
    });
    const inputRef = useRef<HTMLInputElement | null>(null);
    const handleInputRef = useCallback(
      (input: HTMLInputElement | null) => {
        inputRef.current = input;
        if (typeof ref === 'function') {
          ref(input);
        } else if (!isNil(ref)) {
          ref.current = input;
        }
      },
      [ref]
    );

    useLayoutEffect(() => {
      const input = inputRef.current;
      if (!isNil(caret) && !isNil(input) && document.activeElement === input) {
        input.setSelectionRange(caret, caret);
      }
    });

    return (
      <>
        {separator !== undefined && (
          <span className={styles.timePickerSeparator} aria-hidden="true">
            {separator}
          </span>
        )}
        <div
          className={
            UNIT_WIDTH[unit] > NARROW_WIDTH ? styles.timePickerUnitWide : styles.timePickerUnit
          }
        >
          <button
            type="button"
            tabIndex={-1}
            className={styles.timePickerBtn}
            aria-label={increase}
            {...holdUp}
          >
            <ChevronIcon direction="up" />
          </button>
          <input
            ref={handleInputRef}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            role="spinbutton"
            tabIndex={active ? 0 : -1}
            className={styles.timePickerValue}
            aria-label={label}
            aria-valuenow={time[unit]}
            aria-valuemin={0}
            aria-valuemax={UNIT_MAX[unit]}
            value={draft ?? formatUnit(time, unit)}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={handleFocus}
            onBlur={handleBlur}
            {...scrub}
          />
          <button
            type="button"
            tabIndex={-1}
            className={styles.timePickerBtn}
            aria-label={decrease}
            {...holdDown}
          >
            <ChevronIcon direction="down" />
          </button>
        </div>
      </>
    );
  }
);
