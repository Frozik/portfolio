import { err, ok } from '@frozik/utils/result/result';
import { Temporal } from 'temporal-polyfill';

import type { TE164Digits } from '../domain/caller';
import type { INumberingBlock } from '../domain/numbering/numbering-blocks';
import type { INumberingEntry } from '../domain/numbering/numbering-entry';
import { numberingPathOf } from '../domain/numbering/numbering-lookup';
import type { INumberingLookup } from '../domain/ports/numbering-catalogue';
import type { INumberingDownloads } from '../domain/ports/numbering-downloads';
import type { INumberingSource, TNumberingSourceFailure } from '../domain/ports/numbering-source';
import { NumberingCatalogue } from './NumberingCatalogue';
import { NumberingUpdate, PAGE_INTERVAL_MS } from './NumberingUpdate';

const NONE = { country: null, operator: null, operatorName: null, states: [], service: null };
const BLOCKS: Readonly<Record<string, INumberingBlock>> = {
  '7986': {
    digits: '7986',
    ranges: [{ prefixes: ['798650'], operator: 'mts', operatorName: 'МТС', states: [] }],
  },
  '7900': {
    digits: '7900',
    ranges: [{ prefixes: ['79001'], operator: 't2', operatorName: 'Tele2', states: [] }],
  },
};
const LISTED = ['7986', '7900', '7495'];
const START = Temporal.Instant.from('2026-11-23T10:00:00Z');

/** A catalogue kept in memory the way the database keeps it: rows by prefix, drafts beside. */
function memoryCatalogue(): INumberingLookup & INumberingDownloads {
  const rows = new Map<string, INumberingEntry>([
    ['7', { ...NONE, prefix: '7', country: 'RU' }],
    ['7986', { ...NONE, prefix: '7986', operator: 'mts' }],
  ]);
  const drafts = new Map<string, { codes: readonly string[]; blocks: INumberingBlock[] }>();
  return {
    prepare: async () => {},
    entriesFor: async numbers =>
      [...rows.values()].filter(row => numbers.some(number => number.startsWith(row.prefix))),
    sources: async () => [],
    draft: async source => {
      const draft = drafts.get(source);
      return draft === undefined ? null : { codes: draft.codes, done: draft.blocks.length };
    },
    start: async (source, codes) => {
      drafts.set(source, { codes, blocks: [] });
    },
    keep: async (source, block) => {
      drafts.get(source)?.blocks.push(block);
    },
    finish: async source => {
      const draft = drafts.get(source);
      for (const code of draft?.codes ?? []) {
        for (const prefix of [...rows.keys()].filter(key => key.startsWith(code))) {
          rows.delete(prefix);
        }
      }
      for (const block of draft?.blocks ?? []) {
        for (const range of block.ranges) {
          for (const prefix of range.prefixes) {
            rows.set(prefix, { ...NONE, prefix, operator: range.operator });
          }
        }
      }
      drafts.delete(source);
    },
    discard: async source => {
      drafts.delete(source);
    },
  };
}

/** A phone whose database outlives the app: `start` builds the models again over the same one. */
function phone() {
  const numbering = memoryCatalogue();
  let now = START.epochMilliseconds;
  const requests: { readonly page: string; readonly at: number }[] = [];
  const failing = new Map<string, TNumberingSourceFailure>();
  const onRequest: { current: (page: string) => void } = { current: () => {} };
  const request = (page: string) => {
    requests.push({ page, at: now });
    onRequest.current(page);
    return failing.get(page);
  };
  const source: INumberingSource = {
    name: 'kody.su',
    scope: ['79'],
    codes: async () => {
      const failure = request('codes');
      return failure === undefined ? ok(LISTED) : err(failure);
    },
    block: async code => {
      const failure = request(code);
      return failure === undefined ? ok(BLOCKS[code]) : err(failure);
    },
  };
  const diagnostics = { log: () => {}, latest: () => [] };
  const start = async () => {
    const catalogue = new NumberingCatalogue({ numberingLookup: numbering, diagnostics });
    const update = new NumberingUpdate(
      {
        numberingDownloads: numbering,
        clock: {
          now: () => Temporal.Instant.fromEpochMilliseconds(now),
          localNow: () => Temporal.PlainDateTime.from('2026-11-23T11:00'),
          timeZone: () => 'Europe/Amsterdam',
        },
        wait: async milliseconds => {
          now += milliseconds;
        },
        diagnostics,
      },
      source,
      () => catalogue.reload()
    );
    await Promise.all([catalogue.open(), update.load()]);
    await catalogue.learn(['79865003848', '79001234567'] as TE164Digits[]);
    return { catalogue, update };
  };
  return { start, requests, failing, onRequest, numbering };
}

const poolOf = (catalogue: NumberingCatalogue, number: string) =>
  catalogue.detailsOf(number as TE164Digits)?.operatorPool ?? null;

describe('updating the numbering catalogue from a site', () => {
  it('reads every page of its part, then marks the pools the site names', async () => {
    const { start } = phone();
    const { catalogue, update } = await start();
    const before = poolOf(catalogue, '79865003848');
    await update.resume();
    expect([before, poolOf(catalogue, '79865003848'), update.state]).toEqual([
      '7986',
      '798650',
      { kind: 'idle' },
    ]);
  });

  it('asks the site one page at a time, never sooner than the interval apart', async () => {
    const { start, requests } = phone();
    const { update } = await start();
    await update.resume();
    expect(requests.map(({ page }) => page)).toEqual(['codes', '7986', '7900']);
    expect(requests.slice(1).map(({ at }, index) => at - requests[index].at)).toEqual([
      PAGE_INTERVAL_MS,
      PAGE_INTERVAL_MS,
    ]);
  });

  it('reads no page of a code outside the part the source answers for', async () => {
    const { start, requests } = phone();
    const { update } = await start();
    await update.resume();
    expect(requests.some(({ page }) => page === '7495')).toBe(false);
  });

  it('keeps a paused download across a restart and goes on from the next page', async () => {
    const { start, requests, onRequest } = phone();
    const first = await start();
    onRequest.current = page => {
      if (page === '7986') {
        first.update.pause();
      }
    };
    await first.update.resume();
    onRequest.current = () => {};
    const second = await start();
    const paused = second.update.state;
    await second.update.resume();
    expect([
      paused,
      requests.map(({ page }) => page),
      poolOf(second.catalogue, '79001234567'),
    ]).toEqual([
      { kind: 'paused', progress: { done: 1, total: 2 } },
      ['codes', '7986', '7900'],
      '79001',
    ]);
  });

  it('leaves the catalogue as it was until the last page is in', async () => {
    const { start, onRequest } = phone();
    const { catalogue, update } = await start();
    onRequest.current = page => {
      if (page === '7986') {
        update.pause();
      }
    };
    await update.resume();
    expect(poolOf(catalogue, '79865003848')).toBe('7986');
  });

  it('stops at a page the site refuses, and asks for that page again on resume', async () => {
    const { start, requests, failing } = phone();
    const { catalogue, update } = await start();
    failing.set('7900', { kind: 'http', status: 503 });
    await update.resume();
    const failed = update.state;
    failing.clear();
    await update.resume();
    expect([failed, requests.map(({ page }) => page), poolOf(catalogue, '79001234567')]).toEqual([
      { kind: 'failed', progress: { done: 1, total: 2 }, failure: { kind: 'http', status: 503 } },
      ['codes', '7986', '7900', '7900'],
      '79001',
    ]);
  });

  it('forgets a paused download on discard, keeping the catalogue it had', async () => {
    const { start, onRequest, numbering } = phone();
    const { catalogue, update } = await start();
    onRequest.current = page => {
      if (page === '7986') {
        update.pause();
      }
    };
    await update.resume();
    await update.discard();
    expect([
      update.state,
      await numbering.draft('kody.su'),
      poolOf(catalogue, '79865003848'),
    ]).toEqual([{ kind: 'idle' }, null, '7986']);
  });

  it('reads the catalogue’s rows of a number as one path, the shortest first', async () => {
    const entries = await memoryCatalogue().entriesFor(['79865003848'] as TE164Digits[]);
    expect(
      numberingPathOf(entries, '79865003848' as TE164Digits).map(({ prefix }) => prefix)
    ).toEqual(['7', '7986']);
  });
});
