import { sortBy } from 'lodash-es';

import type { TE164Digits } from '../caller';
import type { INumberingEntry } from './numbering-entry';

/** Every prefix a number starts with, `7` to the whole number: the rows that may cover it. */
export function prefixesOf(digits: TE164Digits): readonly string[] {
  return Array.from({ length: digits.length }, (_, index) => digits.slice(0, index + 1));
}

/** The rows covering a number, the shortest prefix first; empty when none does. */
export function numberingPathOf(
  entries: Iterable<INumberingEntry>,
  digits: TE164Digits
): readonly INumberingEntry[] {
  return sortBy(
    [...entries].filter(entry => digits.startsWith(entry.prefix)),
    entry => entry.prefix.length
  );
}
