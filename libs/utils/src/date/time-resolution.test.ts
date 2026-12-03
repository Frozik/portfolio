import { Temporal } from 'temporal-polyfill';

import { ETimeResolution } from './constants';
import { truncatedTo } from './time-resolution';

const MOMENT = Temporal.ZonedDateTime.from('2026-12-04T10:15:59.999999999[Europe/Amsterdam]');

describe('truncation to a time precision', () => {
  it.each<[ETimeResolution, string]>([
    [ETimeResolution.Minutes, '10:15:00'],
    [ETimeResolution.Seconds, '10:15:59'],
    [ETimeResolution.Milliseconds, '10:15:59.999'],
    [ETimeResolution.Microseconds, '10:15:59.999999'],
    [ETimeResolution.Nanoseconds, '10:15:59.999999999'],
  ])('cuts to %s without rounding up', (resolution, expected) => {
    expect(truncatedTo(MOMENT, resolution, true).toPlainTime().toString()).toBe(expected);
  });

  it('keeps only the day when no time is shown', () => {
    expect(truncatedTo(MOMENT, ETimeResolution.Nanoseconds, false).toString()).toBe(
      '2026-12-04T00:00:00+01:00[Europe/Amsterdam]'
    );
  });
});
