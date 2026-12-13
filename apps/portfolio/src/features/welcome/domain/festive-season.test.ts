import { Temporal } from 'temporal-polyfill';

import { isFestiveSeason } from './festive-season';

const on = (isoDate: string) => isFestiveSeason(Temporal.PlainDate.from(isoDate));

describe('the festive season', () => {
  it('starts on 10 December', () => {
    expect(on('2026-12-09')).toBe(false);
    expect(on('2026-12-10')).toBe(true);
  });

  it('runs over the new year', () => {
    expect(on('2026-12-31')).toBe(true);
    expect(on('2027-01-01')).toBe(true);
  });

  it('ends after 10 January', () => {
    expect(on('2027-01-10')).toBe(true);
    expect(on('2027-01-11')).toBe(false);
  });

  it('is off for the rest of the year', () => {
    expect(on('2026-07-15')).toBe(false);
    expect(on('2026-11-30')).toBe(false);
    expect(on('2027-02-01')).toBe(false);
  });
});
