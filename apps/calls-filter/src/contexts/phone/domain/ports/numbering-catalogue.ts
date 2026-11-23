import type { Temporal } from 'temporal-polyfill';

import type { TE164Digits } from '../caller';
import type { INumberingEntry } from '../numbering/numbering-entry';

/** Where a source's part of the catalogue came from: the shipped table or a download. */
export interface INumberingSourceState {
  readonly source: string;
  readonly at: Temporal.Instant;
  readonly codes: number;
}

/** The world's numbering catalogue, kept in the app's database: thousands of rows, read by prefix. */
export interface INumberingLookup {
  /** Fills the catalogue from the table the app ships with, when that table is newer. */
  prepare(): Promise<void>;
  /** Every row covering any of the numbers. */
  entriesFor(numbers: readonly TE164Digits[]): Promise<readonly INumberingEntry[]>;
  sources(): Promise<readonly INumberingSourceState[]>;
}
