import { assertNever } from '@frozik/utils/assert/assertNever';
import type { ETimeResolution } from '@frozik/utils/date/constants';
import { smallestUnitOf } from '@frozik/utils/date/time-resolution';
import type { Temporal } from 'temporal-polyfill';

export type TTimeUnit = 'hour' | 'minute' | 'second' | 'millisecond' | 'microsecond' | 'nanosecond';

/** Coarsest first: a resolution shows a prefix of them. */
const UNITS: readonly TTimeUnit[] = [
  'hour',
  'minute',
  'second',
  'millisecond',
  'microsecond',
  'nanosecond',
];
const THOUSANDTHS_MAX = 999;
const DECIMAL_BASE = 10;
const NOT_A_DIGIT = /\D/g;

export const UNIT_MAX: Readonly<Record<TTimeUnit, number>> = {
  hour: 23,
  minute: 59,
  second: 59,
  millisecond: THOUSANDTHS_MAX,
  microsecond: THOUSANDTHS_MAX,
  nanosecond: THOUSANDTHS_MAX,
};

export const UNIT_WIDTH: Readonly<Record<TTimeUnit, number>> = {
  hour: 2,
  minute: 2,
  second: 2,
  millisecond: 3,
  microsecond: 3,
  nanosecond: 3,
};

const NARROW_SPACE = ' ';

/** Written before the unit: "10:30:45.123 456 789". */
export const UNIT_SEPARATOR: Readonly<Record<TTimeUnit, string | undefined>> = {
  hour: undefined,
  minute: ':',
  second: ':',
  millisecond: '.',
  microsecond: NARROW_SPACE,
  nanosecond: NARROW_SPACE,
};

export function formatUnit(time: Temporal.PlainTime, unit: TTimeUnit): string {
  return String(time[unit]).padStart(UNIT_WIDTH[unit], '0');
}

export interface IUnitEdit {
  readonly digits: string;
  /** Where the caret stands among the digits after the edit. */
  readonly caret: number;
}

/**
 * Reads a unit's text field after an edit, `caret` being where the browser left it.
 * A field that would grow past its width overtypes the digits after the caret; a digit
 * typed after the last one starts the value anew — "15" and then "7" in the minutes is 07.
 */
export function editUnitText(text: string, caret: number, unit: TTimeUnit): IUnitEdit {
  const digits = text.replace(NOT_A_DIGIT, '');
  const before = text.slice(0, caret).replace(NOT_A_DIGIT, '').length;
  const width = UNIT_WIDTH[unit];
  const extra = digits.length - width;
  if (extra <= 0) {
    return { digits, caret: before };
  }
  if (before === digits.length) {
    const fresh = digits.slice(width, width * 2);
    return { digits: fresh, caret: fresh.length };
  }
  return { digits: digits.slice(0, before) + digits.slice(before + extra), caret: before };
}

export function unitsOf(resolution: ETimeResolution): readonly TTimeUnit[] {
  return UNITS.slice(0, UNITS.indexOf(smallestUnitOf(resolution)) + 1);
}

function withUnit(time: Temporal.PlainTime, unit: TTimeUnit, value: number): Temporal.PlainTime {
  switch (unit) {
    case 'hour':
      return time.with({ hour: value });
    case 'minute':
      return time.with({ minute: value });
    case 'second':
      return time.with({ second: value });
    case 'millisecond':
      return time.with({ millisecond: value });
    case 'microsecond':
      return time.with({ microsecond: value });
    case 'nanosecond':
      return time.with({ nanosecond: value });
    default:
      return assertNever(unit);
  }
}

function wrap(value: number, max: number): number {
  const size = max + 1;
  return ((value % size) + size) % size;
}

/** Steps one unit without carrying into the next: each spinner is independent. */
export function stepUnit(
  time: Temporal.PlainTime,
  unit: TTimeUnit,
  diff: number
): Temporal.PlainTime {
  return withUnit(time, unit, wrap(time[unit] + diff, UNIT_MAX[unit]));
}

export interface ITypedUnit {
  readonly time: Temporal.PlainTime;
  /** The digits typed into the unit so far; empty once it is complete. */
  readonly digits: string;
  /** No further digit could fit: "7" in the minutes, "15" in the hours, "123" in the milliseconds. */
  readonly complete: boolean;
}

/** Types the digits the way a time field takes them: the unit fills as they come, too large a number stops at its last value. */
export function typeIntoUnit(
  time: Temporal.PlainTime,
  unit: TTimeUnit,
  digits: string
): ITypedUnit {
  const value = Math.min(Number(digits), UNIT_MAX[unit]);
  const complete = digits.length >= UNIT_WIDTH[unit] || value * DECIMAL_BASE > UNIT_MAX[unit];

  return { time: withUnit(time, unit, value), digits: complete ? '' : digits, complete };
}
