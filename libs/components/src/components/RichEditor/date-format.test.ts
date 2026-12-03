import { Temporal } from 'temporal-polyfill';

import { defaultFormatDate } from './date-format';

function formatted(moment: string): string {
  return defaultFormatDate(Temporal.ZonedDateTime.from(`${moment}[UTC]`));
}

describe('default date format', () => {
  it.each([
    ['2026-03-10T00:00', '2026-03-10'],
    ['2026-03-10T14:05', '2026-03-10 14:05'],
    ['2026-03-10T14:05:07', '2026-03-10 14:05:07'],
    ['2026-03-10T14:05:07.12', '2026-03-10 14:05:07.120'],
    ['2026-03-10T14:05:07.000123', '2026-03-10 14:05:07.000123'],
    ['2026-03-10T00:00:00.000000001', '2026-03-10 00:00:00.000000001'],
  ])('writes %s down to its last non-zero unit', (moment, expected) => {
    expect(formatted(moment)).toBe(expected);
  });
});
