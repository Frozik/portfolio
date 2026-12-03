const NANOSECOND_DIGITS = 9;

/** The digits after the decimal point of a second, in nanoseconds: ".5" is 500 000 000; digits past the ninth are dropped. */
export function nanosecondsOf(digits: string): number {
  return Number(digits.slice(0, NANOSECOND_DIGITS).padEnd(NANOSECOND_DIGITS, '0'));
}
