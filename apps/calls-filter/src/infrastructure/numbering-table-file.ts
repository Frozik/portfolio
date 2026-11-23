import { sortBy } from 'lodash-es';
import { Temporal } from 'temporal-polyfill';

import type { INumberingEntry } from '../contexts/phone/domain/numbering/numbering-entry';
import type { IAppDatabase } from './app-database';
import { countryOf, operatorOf, serviceOf, statesOf } from './numbering-codes-read';

/** A row of the shipped table: an entry of the catalogue and the source it came from. */
interface INumberingTableRow extends INumberingEntry {
  readonly source: string;
}

/** A source the shipped table holds a download of: when, and the codes it answers for. */
interface INumberingTableSource {
  readonly source: string;
  readonly at: Temporal.Instant;
  readonly codes: readonly string[];
}

export interface INumberingTable {
  readonly sources: readonly INumberingTableSource[];
  readonly rows: readonly INumberingTableRow[];
}

const TITLE =
  '# Calls Filter numbering ranges, one prefix per line: prefix, source, country, operator, operator name, states, service';
const VERSION = '# version ';
const SOURCE = '# source ';
const FIELD = '\t';
const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;
const HEX = 16;
const VERSION_DIGITS = 8;

/** A hash of the rows that changes with any of them: the native side refills when it differs. */
function versionOf(body: string): string {
  let hash = FNV_OFFSET;
  for (let index = 0; index < body.length; index += 1) {
    hash = Math.imul(hash ^ body.charCodeAt(index), FNV_PRIME) >>> 0;
  }
  return `${hash.toString(HEX).padStart(VERSION_DIGITS, '0')}-${body.length}`;
}

function rowOf(line: string): INumberingTableRow {
  const [prefix, source, country, operator, operatorName, states, service] = line.split(FIELD);
  const field = (value: string | undefined) => (value === undefined || value === '' ? null : value);
  return {
    prefix,
    source,
    country: countryOf(field(country)),
    operator: operatorOf(field(operator)),
    operatorName: field(operatorName),
    states: statesOf(field(states)),
    service: serviceOf(field(service)),
  };
}

/** The table the app ships in its assets, as the native side reads it to fill the catalogue. */
export function parseNumberingTable(text: string): INumberingTable {
  const lines = text.split('\n').filter(line => line !== '');
  const sources = lines
    .filter(line => line.startsWith(SOURCE))
    .map(line => {
      const [source, at, codes] = line.slice(SOURCE.length).split(' ');
      return { source, at: Temporal.Instant.from(at), codes: codes.split(',') };
    });
  return { sources, rows: lines.filter(line => !line.startsWith('#')).map(rowOf) };
}

export function formatNumberingTable(table: INumberingTable): string {
  const body = sortBy(table.rows, row => row.prefix)
    .map(row =>
      [
        row.prefix,
        row.source,
        row.country ?? '',
        row.operator ?? '',
        row.operatorName ?? '',
        row.states.join(','),
        row.service ?? '',
      ].join(FIELD)
    )
    .map(line => `${line}\n`)
    .join('');
  const sources = table.sources.map(
    ({ source, at, codes }) => `${SOURCE}${source} ${at.toString()} ${codes.join(',')}\n`
  );
  return `${TITLE}\n${VERSION}${versionOf(body)}\n${sources.join('')}${body}`;
}

/** An empty database filled with the table: what the native side does on a phone's first start. */
export async function fillNumbering(database: IAppDatabase, table: INumberingTable): Promise<void> {
  await database.run([
    ...table.rows.map(row => ({
      sql: 'INSERT INTO numbering_ranges (prefix, source, country, operator, operator_name, states, service) VALUES (?, ?, ?, ?, ?, ?, ?)',
      args: [
        row.prefix,
        row.source,
        row.country,
        row.operator,
        row.operatorName,
        row.states.join(','),
        row.service,
      ],
    })),
    ...table.sources.map(({ source, at, codes }) => ({
      sql: 'INSERT INTO numbering_sources (source, updated_at_epoch_ms, codes) VALUES (?, ?, ?)',
      args: [source, at.epochMilliseconds, codes.join(',')],
    })),
  ]);
}

/** The catalogue in the database written back as the table to ship. */
export async function readNumbering(database: IAppDatabase): Promise<INumberingTable> {
  const rows = await database.query(
    'SELECT prefix, source, country, operator, operator_name, states, service FROM numbering_ranges ORDER BY prefix'
  );
  const sources = await database.query(
    'SELECT source, updated_at_epoch_ms, codes FROM numbering_sources ORDER BY source'
  );
  const textOf = (value: unknown) => (typeof value === 'string' && value !== '' ? value : null);
  return {
    sources: sources.map(row => ({
      source: String(row.source),
      at: Temporal.Instant.fromEpochMilliseconds(Number(row.updated_at_epoch_ms)),
      codes: String(row.codes).split(','),
    })),
    rows: rows.map(row => ({
      prefix: String(row.prefix),
      source: String(row.source),
      country: countryOf(textOf(row.country)),
      operator: operatorOf(textOf(row.operator)),
      operatorName: textOf(row.operator_name),
      states: statesOf(textOf(row.states)),
      service: serviceOf(textOf(row.service)),
    })),
  };
}
