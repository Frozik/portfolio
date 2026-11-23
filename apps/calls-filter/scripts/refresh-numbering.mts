import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { Temporal } from 'temporal-polyfill';

import { NumberingUpdate } from '../src/contexts/phone/application/NumberingUpdate';
import { kodyNumberingSource } from '../src/infrastructure/kody-numbering-source';
import { nodeDatabase } from '../src/infrastructure/node-database';
import {
  fillNumbering,
  formatNumberingTable,
  parseNumberingTable,
  readNumbering,
} from '../src/infrastructure/numbering-table-file';
import { sqliteNumbering } from '../src/infrastructure/sqlite-numbering';

const TABLE = join(
  import.meta.dirname,
  '../modules/call-screening/android/src/main/assets/numbering-ranges.tsv'
);
const AGENT = 'CallsFilter/refresh-numbering (+https://github.com/Frozik/portfolio)';

const database = nodeDatabase();
await fillNumbering(database, parseNumberingTable(readFileSync(TABLE, 'utf8')));
const numbering = sqliteNumbering(database, async () => {});
const diagnostics = {
  log: (level: string, _category: string, event: string, fields?: object) => {
    process.stdout.write(`${level} ${event} ${JSON.stringify(fields ?? {})}\n`);
  },
  latest: () => [],
};
const ports = {
  numberingDownloads: {
    ...numbering,
    keep: async (...args: Parameters<typeof numbering.keep>) => {
      await numbering.keep(...args);
      const draft = await numbering.draft(args[0]);
      process.stdout.write(`${draft?.done ?? 0}/${draft?.codes.length ?? 0}\n`);
    },
  },
  clock: {
    now: () => Temporal.Now.instant(),
    localNow: () => Temporal.Now.plainDateTimeISO(),
    timeZone: () => Temporal.Now.timeZoneId(),
  },
  wait: (milliseconds: number) => new Promise<void>(resolve => setTimeout(resolve, milliseconds)),
  diagnostics,
};

for (const source of [kodyNumberingSource(AGENT)]) {
  const update = new NumberingUpdate(ports, source, async () => {});
  await update.resume();
  if (update.state.kind !== 'idle') {
    process.exit(1);
  }
}
writeFileSync(TABLE, formatNumberingTable(await readNumbering(database)));
