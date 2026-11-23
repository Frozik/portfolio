import { Temporal } from 'temporal-polyfill';

import type { TE164Digits } from '../contexts/phone/domain/caller';
import { nodeDatabase } from './node-database';
import type { INumberingTable } from './numbering-table-file';
import { fillNumbering } from './numbering-table-file';
import { sqliteNumbering } from './sqlite-numbering';

const NONE = { country: null, operator: null, operatorName: null, states: [], service: null };
const SHIPPED: INumberingTable = {
  sources: [
    { source: 'kody.su', at: Temporal.Instant.from('2026-11-01T00:00:00Z'), codes: ['7986'] },
  ],
  rows: [
    { ...NONE, prefix: '7', source: 'shipped', country: 'RU' },
    { ...NONE, prefix: '7986', source: 'kody.su', operator: 'mts', states: ['moscow'] },
    { ...NONE, prefix: '7495', source: 'shipped', states: ['moscow'] },
    { ...NONE, prefix: '31', source: 'shipped', country: 'NL' },
  ],
};
const NOW = Temporal.Instant.from('2026-11-23T12:00:00Z');

async function catalogue() {
  const database = nodeDatabase();
  await fillNumbering(database, SHIPPED);
  return sqliteNumbering(database, async () => {});
}

const prefixes = async (numbering: Awaited<ReturnType<typeof catalogue>>, number: string) =>
  (await numbering.entriesFor([number as TE164Digits])).map(({ prefix }) => prefix).sort();

describe('the numbering catalogue in the app’s database', () => {
  it('finds every row a number starts with, in one query for many numbers', async () => {
    const numbering = await catalogue();
    const found = await numbering.entriesFor(['79865003848', '31612345678'] as TE164Digits[]);
    expect(found.map(({ prefix }) => prefix).sort()).toEqual(['31', '7', '7986']);
  });

  it('keeps a download aside until it finishes, then puts it in place of its codes', async () => {
    const numbering = await catalogue();
    await numbering.start('kody.su', ['7986']);
    await numbering.keep('kody.su', {
      digits: '7986',
      ranges: [{ prefixes: ['798650'], operator: 'mts', operatorName: 'МТС', states: [] }],
    });
    const meanwhile = await prefixes(numbering, '79865003848');
    await numbering.finish('kody.su', NOW);

    expect([
      meanwhile,
      await prefixes(numbering, '79865003848'),
      await numbering.draft('kody.su'),
    ]).toEqual([['7', '7986'], ['7', '798650'], null]);
    expect(await numbering.sources()).toEqual([{ source: 'kody.su', at: NOW, codes: 1 }]);
  });

  it('leaves the rows outside a download’s codes as they were', async () => {
    const numbering = await catalogue();
    await numbering.start('kody.su', ['7986']);
    await numbering.finish('kody.su', NOW);
    expect(await prefixes(numbering, '74951234567')).toEqual(['7', '7495']);
  });

  it('remembers how far a download came, and forgets it on discard', async () => {
    const numbering = await catalogue();
    await numbering.start('kody.su', ['7986', '7900']);
    await numbering.keep('kody.su', { digits: '7986', ranges: [] });
    const paused = await numbering.draft('kody.su');
    await numbering.discard('kody.su');
    expect([
      paused,
      await numbering.draft('kody.su'),
      await prefixes(numbering, '79861234567'),
    ]).toEqual([{ codes: ['7986', '7900'], done: 1 }, null, ['7', '7986']]);
  });
});
