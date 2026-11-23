import { chunk, uniq } from 'lodash-es';
import { Temporal } from 'temporal-polyfill';

import { blockEntries } from '../contexts/phone/domain/numbering/numbering-blocks';
import type { INumberingEntry } from '../contexts/phone/domain/numbering/numbering-entry';
import { prefixesOf } from '../contexts/phone/domain/numbering/numbering-lookup';
import type { INumberingLookup } from '../contexts/phone/domain/ports/numbering-catalogue';
import type { INumberingDownloads } from '../contexts/phone/domain/ports/numbering-downloads';
import type { IAppDatabase, TSqlRow } from './app-database';
import { countryOf, operatorOf, serviceOf, statesOf } from './numbering-codes-read';

/** Well under SQLite's limit of `?` in one statement on every Android version. */
const PREFIXES_PER_QUERY = 500;
/** After every digit: `prefix >= '7986' AND prefix < '7986:'` is everything under +7 986. */
const PAST_THE_DIGITS = ':';
const COLUMNS = 'prefix, country, operator, operator_name, states, service';

function text(row: TSqlRow, column: string): string | null {
  const value = row[column];
  return typeof value === 'string' ? value : null;
}

function entryOf(row: TSqlRow): INumberingEntry {
  return {
    prefix: text(row, 'prefix') ?? '',
    country: countryOf(text(row, 'country')),
    operator: operatorOf(text(row, 'operator')),
    operatorName: text(row, 'operator_name'),
    states: statesOf(text(row, 'states')),
    service: serviceOf(text(row, 'service')),
  };
}

function codesOf(row: TSqlRow): readonly string[] {
  const codes = text(row, 'codes');
  return codes === null || codes === '' ? [] : codes.split(',');
}

/**
 * The numbering catalogue in the app's database: rows read by the prefixes of the numbers asked,
 * downloads kept page by page beside it and laid over it in one transaction.
 */
export function sqliteNumbering(
  database: IAppDatabase,
  /** Fills the catalogue from the table the app ships with; the native side owns that. */
  seed: () => Promise<void>
): INumberingLookup & INumberingDownloads {
  return {
    prepare: seed,

    async entriesFor(numbers) {
      const prefixes = uniq(numbers.flatMap(prefixesOf));
      const pages = await Promise.all(
        chunk(prefixes, PREFIXES_PER_QUERY).map(part =>
          database.query(
            `SELECT ${COLUMNS} FROM numbering_ranges WHERE prefix IN (${part.map(() => '?').join(', ')})`,
            part
          )
        )
      );
      return pages.flat().map(entryOf);
    },

    async sources() {
      const rows = await database.query(
        'SELECT source, updated_at_epoch_ms, codes FROM numbering_sources ORDER BY source'
      );
      return rows.map(row => ({
        source: text(row, 'source') ?? '',
        at: Temporal.Instant.fromEpochMilliseconds(Number(row.updated_at_epoch_ms)),
        codes: codesOf(row).length,
      }));
    },

    async draft(source) {
      const [row] = await database.query(
        'SELECT codes, done FROM numbering_drafts WHERE source = ?',
        [source]
      );
      return row === undefined ? null : { codes: codesOf(row), done: Number(row.done) };
    },

    start: (source, codes) =>
      database.run([
        { sql: 'DELETE FROM numbering_staging WHERE source = ?', args: [source] },
        {
          sql: 'INSERT OR REPLACE INTO numbering_drafts (source, codes, done) VALUES (?, ?, 0)',
          args: [source, codes.join(',')],
        },
      ]),

    keep: (source, block) =>
      database.run([
        ...blockEntries(block).map(entry => ({
          sql: `INSERT OR REPLACE INTO numbering_staging (source, ${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          args: [
            source,
            entry.prefix,
            entry.country,
            entry.operator,
            entry.operatorName,
            entry.states.join(','),
            entry.service,
          ],
        })),
        { sql: 'UPDATE numbering_drafts SET done = done + 1 WHERE source = ?', args: [source] },
      ]),

    async finish(source, at) {
      const [row] = await database.query('SELECT codes FROM numbering_drafts WHERE source = ?', [
        source,
      ]);
      const codes = row === undefined ? [] : codesOf(row);
      await database.run([
        ...codes.map(code => ({
          sql: 'DELETE FROM numbering_ranges WHERE prefix >= ? AND prefix < ?',
          args: [code, `${code}${PAST_THE_DIGITS}`],
        })),
        {
          sql: `INSERT OR REPLACE INTO numbering_ranges (${COLUMNS}, source) SELECT ${COLUMNS}, source FROM numbering_staging WHERE source = ?`,
          args: [source],
        },
        {
          sql: 'INSERT OR REPLACE INTO numbering_sources (source, updated_at_epoch_ms, codes) VALUES (?, ?, ?)',
          args: [source, at.epochMilliseconds, codes.join(',')],
        },
        { sql: 'DELETE FROM numbering_staging WHERE source = ?', args: [source] },
        { sql: 'DELETE FROM numbering_drafts WHERE source = ?', args: [source] },
      ]);
    },

    discard: source =>
      database.run([
        { sql: 'DELETE FROM numbering_staging WHERE source = ?', args: [source] },
        { sql: 'DELETE FROM numbering_drafts WHERE source = ?', args: [source] },
      ]),
  };
}
