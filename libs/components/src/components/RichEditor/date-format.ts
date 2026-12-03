import { isNil } from 'lodash-es';
import type { Temporal } from 'temporal-polyfill';

export function formatDateOnly(value: Temporal.ZonedDateTime): string {
  return value.toPlainDate().toString();
}

const FINEST_UNITS_FIRST = ['nanosecond', 'microsecond', 'millisecond', 'second'] as const;

/** `YYYY-MM-DD`, followed by the time down to the last non-zero unit, the nanosecond included. */
export function defaultFormatDate(value: Temporal.ZonedDateTime): string {
  const dateTime = value.toPlainDateTime();
  const smallestUnit =
    FINEST_UNITS_FIRST.find(unit => dateTime[unit] !== 0) ??
    (dateTime.hour !== 0 || dateTime.minute !== 0 ? 'minute' : undefined);

  return isNil(smallestUnit)
    ? formatDateOnly(value)
    : dateTime.toString({ smallestUnit }).replace('T', ' ');
}
