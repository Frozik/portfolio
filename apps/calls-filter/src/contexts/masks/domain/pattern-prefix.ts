import { exactText } from './pattern';
import type { TPattern } from './pattern';

/** A pattern that says no more than «the number is this» or «the number starts with this». */
export interface IPatternPrefix {
  readonly digits: string;
  readonly exact: boolean;
}

/**
 * The prefix a pattern stands for: an exact number, or digits followed by one closing `*`;
 * `null` for any other shape, which only a regular expression can say.
 */
export function patternPrefix(pattern: TPattern): IPatternPrefix | null {
  const exact = exactText(pattern);
  if (exact !== null) {
    return { digits: exact, exact: true };
  }
  const last = pattern.at(-1);
  if (last?.symbol.kind !== 'any' || last.min !== 0 || last.max !== null) {
    return null;
  }
  const digits = exactText(pattern.slice(0, -1));
  return digits === null ? null : { digits, exact: false };
}
