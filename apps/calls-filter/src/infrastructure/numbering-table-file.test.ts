import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Language } from '@frozik/utils/i18n/language';
import { Temporal } from 'temporal-polyfill';

import type { TE164Digits } from '../contexts/phone/domain/caller';
import { numberingDetailsOf } from '../contexts/phone/domain/numbering/numbering-details';
import { numberingPathOf } from '../contexts/phone/domain/numbering/numbering-lookup';
import { EN_NUMBERING } from '../texts/numbering/en';
import type { INumberingTexts } from '../texts/numbering/numbering-texts';
import { RU_NUMBERING } from '../texts/numbering/ru';
import { nodeDatabase } from './node-database';
import {
  fillNumbering,
  formatNumberingTable,
  parseNumberingTable,
  readNumbering,
} from './numbering-table-file';

const TEXT = readFileSync(
  join(__dirname, '../../modules/call-screening/android/src/main/assets/numbering-ranges.tsv'),
  'utf8'
);
const TABLE = parseNumberingTable(TEXT);
const ROWS = TEXT.split('\n').filter(line => line !== '' && !line.startsWith('#'));
const LANGUAGES: Readonly<Record<Language, INumberingTexts>> = {
  en: EN_NUMBERING,
  ru: RU_NUMBERING,
};

const detailsOf = (number: string) =>
  numberingDetailsOf(numberingPathOf(TABLE.rows, number as TE164Digits));

function unnamedCodes(texts: INumberingTexts): readonly string[] {
  const states: Readonly<Record<string, Readonly<Record<string, string>>>> = texts.states;
  const named = (names: Readonly<Record<string, string>>, code: string) =>
    code === '' || Object.hasOwn(names, code);
  return ROWS.flatMap(line => {
    const [prefix, , country, operator, , stateCodes, service] = line.split('\t');
    return [
      named(texts.countries, country) ? [] : [`${prefix} country ${country}`],
      named(texts.operators, operator) ? [] : [`${prefix} operator ${operator}`],
      named(texts.services, service) ? [] : [`${prefix} service ${service}`],
      stateCodes === ''
        ? []
        : stateCodes
            .split(',')
            .filter(state => states[country]?.[state] === undefined)
            .map(state => `${prefix} state ${country}/${state}`),
    ].flat();
  });
}

describe('the numbering table the app ships', () => {
  it('lists every prefix once, in digits only', () => {
    const prefixes = TABLE.rows.map(row => row.prefix);
    expect([new Set(prefixes).size, prefixes.filter(prefix => !/^\d+$/.test(prefix))]).toEqual([
      prefixes.length,
      [],
    ]);
  });

  it('is written back exactly as it was read', () => {
    expect(formatNumberingTable(TABLE)).toBe(TEXT);
  });

  it('comes back unchanged from the database it fills', async () => {
    const database = nodeDatabase();
    await fillNumbering(database, TABLE);
    expect(formatNumberingTable(await readNumbering(database))).toBe(TEXT);
  });

  it('keeps the ranges of kody.su under the codes it answers for, the pools it lists', () => {
    const kody = TABLE.sources.find(({ source }) => source === 'kody.su');
    expect(kody?.codes).toContain('7986');
    expect(detailsOf('79865003848')).toMatchObject({
      country: 'RU',
      operator: 'mts',
      operatorPool: '798650',
    });
  });

  it('tells a number by its longest row: the network and the region it was given to', () => {
    expect(detailsOf('79630001234')).toMatchObject({
      operator: 'beeline',
      states: ['kirov-oblast'],
    });
    expect(detailsOf('78123456789')).toMatchObject({ states: ['saint-petersburg'] });
    expect(detailsOf('12015550123')).toMatchObject({ country: 'US', states: ['new-jersey'] });
    expect(detailsOf('31612345678')).toMatchObject({ country: 'NL', operator: null });
  });

  it('tells countries that share a calling code apart', () => {
    expect(
      ['77011234567', '74951234567', '12685551234', '35818123456'].map(
        number => detailsOf(number)?.country
      )
    ).toEqual(['KZ', 'RU', 'AG', 'AX']);
  });

  it('knows the services that belong to no country', () => {
    expect(detailsOf('88161234567')).toMatchObject({
      country: null,
      operator: 'iridium',
      service: 'global-mobile-satellite',
    });
  });

  it.each(Object.entries(LANGUAGES))('names every code it uses in %s', (_language, texts) => {
    expect(unnamedCodes(texts)).toEqual([]);
  });

  it('reads the sources it holds downloads of, with their date', () => {
    expect(TABLE.sources[0]?.at).toEqual(Temporal.Instant.from('2026-11-23T11:42:00Z'));
  });
});
