import { ETimeResolution } from '@frozik/utils/date/constants';
import type { TResolutionUnit } from '@frozik/utils/date/time-resolution';
import { smallestUnitOf } from '@frozik/utils/date/time-resolution';
import { isNil } from 'lodash-es';
import { Temporal } from 'temporal-polyfill';

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_MILLISECOND = 0.001;

export type TNativeInputType = 'date' | 'datetime-local';

export function nativeInputType(showTime: boolean): TNativeInputType {
  return showTime ? 'datetime-local' : 'date';
}

/**
 * Step of a `datetime-local` input in seconds; a minute unless finer units are shown.
 * The input holds no unit below the millisecond, so a finer resolution stops there.
 */
export function nativeInputStep(resolution: ETimeResolution): number {
  switch (resolution) {
    case ETimeResolution.Nanoseconds:
    case ETimeResolution.Microseconds:
    case ETimeResolution.Milliseconds:
      return SECONDS_PER_MILLISECOND;
    case ETimeResolution.Seconds:
      return 1;
    default:
      return SECONDS_PER_MINUTE;
  }
}

const NATIVE_FINEST_UNIT = 'millisecond';
const FINER_THAN_NATIVE: ReadonlySet<TResolutionUnit> = new Set(['microsecond', 'nanosecond']);

function nativeUnitOf(resolution: ETimeResolution): TResolutionUnit {
  const unit = smallestUnitOf(resolution);
  return FINER_THAN_NATIVE.has(unit) ? NATIVE_FINEST_UNIT : unit;
}

/** The value attribute of the hidden native input for the current field value. */
export function toNativeInputValue(
  value: Temporal.ZonedDateTime | undefined,
  type: TNativeInputType,
  resolution: ETimeResolution
): string {
  if (isNil(value)) {
    return '';
  }
  return type === 'date'
    ? value.toPlainDate().toString()
    : value.toPlainDateTime().toString({ smallestUnit: nativeUnitOf(resolution) });
}

export function toNativeInputBound(
  date: Temporal.PlainDate | undefined,
  type: TNativeInputType
): string | undefined {
  if (isNil(date)) {
    return undefined;
  }
  return type === 'date' ? date.toString() : `${date.toString()}T00:00`;
}

/** The field value the native input reports; an empty input clears the field. */
export function fromNativeInputValue(
  text: string,
  type: TNativeInputType,
  timeZone: string
): Temporal.ZonedDateTime | undefined {
  if (text.length === 0) {
    return undefined;
  }
  return type === 'date'
    ? Temporal.PlainDate.from(text).toZonedDateTime({ timeZone })
    : Temporal.PlainDateTime.from(text).toZonedDateTime(timeZone);
}
