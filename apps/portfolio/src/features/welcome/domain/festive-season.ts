import type { Temporal } from 'temporal-polyfill';

const DECEMBER = 12;
const JANUARY = 1;
const SEASON_STARTS_ON_DECEMBER = 10;
const SEASON_ENDS_ON_JANUARY = 10;

/** The winter holidays the landing dresses up for: from 10 December to 10 January, both days included. */
export function isFestiveSeason(date: Temporal.PlainDate): boolean {
  return (
    (date.month === DECEMBER && date.day >= SEASON_STARTS_ON_DECEMBER) ||
    (date.month === JANUARY && date.day <= SEASON_ENDS_ON_JANUARY)
  );
}
