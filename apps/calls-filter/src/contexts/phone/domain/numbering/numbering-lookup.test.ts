import type { TE164Digits } from '../caller';
import type { INumberingEntry } from './numbering-entry';
import { numberingPathOf, prefixesOf } from './numbering-lookup';

function entry(prefix: string): INumberingEntry {
  return { prefix, country: null, operator: null, operatorName: null, states: [], service: null };
}

const ENTRIES = ['31', '7', '7963', '796300', '7963000', '796301', '77'].map(entry);

const pathOf = (digits: string) =>
  numberingPathOf(ENTRIES, digits as TE164Digits).map(({ prefix }) => prefix);

describe('telling a number by the numbering catalogue', () => {
  it('reads every row the number starts with, the shortest first', () => {
    expect(pathOf('79630001234')).toEqual(['7', '7963', '796300', '7963000']);
  });

  it('stops at the longest row that covers the number', () => {
    expect([pathOf('79630051234'), pathOf('74951234567')]).toEqual([
      ['7', '7963', '796300'],
      ['7'],
    ]);
  });

  it('tells a country apart from another under the same calling code', () => {
    expect(pathOf('77011234567')).toEqual(['7', '77']);
  });

  it('knows nothing of a number no row covers', () => {
    expect(pathOf('4930123456')).toEqual([]);
  });

  it('asks for every prefix of the number, its first digit to the last', () => {
    expect(prefixesOf('7963' as TE164Digits)).toEqual(['7', '79', '796', '7963']);
  });
});
