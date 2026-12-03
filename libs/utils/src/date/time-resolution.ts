import type { Temporal } from 'temporal-polyfill';
import { assertNever } from '../assert/assertNever';
import { ETimeResolution } from './constants';

export type TResolutionUnit = 'minute' | 'second' | 'millisecond' | 'microsecond' | 'nanosecond';

export function smallestUnitOf(resolution: ETimeResolution): TResolutionUnit {
  switch (resolution) {
    case ETimeResolution.Nanoseconds:
      return 'nanosecond';
    case ETimeResolution.Microseconds:
      return 'microsecond';
    case ETimeResolution.Milliseconds:
      return 'millisecond';
    case ETimeResolution.Seconds:
      return 'second';
    case ETimeResolution.Minutes:
      return 'minute';
    default:
      return assertNever(resolution);
  }
}

/** What a control of that precision has no place for is cut, never rounded: the moment must not move forward. */
export function truncatedTo(
  value: Temporal.ZonedDateTime,
  resolution: ETimeResolution,
  showTime: boolean
): Temporal.ZonedDateTime {
  return value.round({
    smallestUnit: showTime ? smallestUnitOf(resolution) : 'day',
    roundingMode: 'trunc',
  });
}
