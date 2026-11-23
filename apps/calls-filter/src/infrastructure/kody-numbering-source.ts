import type { TResult } from '@frozik/utils/result/result';
import { err, ok } from '@frozik/utils/result/result';

import type {
  INumberingSource,
  TNumberingSourceFailure,
} from '../contexts/phone/domain/ports/numbering-source';
import { kodyOperator, kodyStates } from './kody-names';
import { kodyCodes, kodyRows } from './kody-pages';

const SITE = 'https://www.kody.su';
/** Russia's country code: kody.su lists Russian mobile codes only. */
const COUNTRY = '7';
/** The part of the catalogue kody.su answers for: Russia's mobile numbers, +7 9xx. */
const MOBILE_NUMBERS = '79';

async function page(
  path: string,
  agent: string
): Promise<TResult<string, TNumberingSourceFailure>> {
  let response: Response;
  try {
    response = await fetch(`${SITE}${path}`, { headers: { 'User-Agent': agent } });
  } catch {
    return err({ kind: 'offline' });
  }
  return response.ok ? ok(await response.text()) : err({ kind: 'http', status: response.status });
}

/** kody.su's pages of Russian mobile codes: the index of codes, then one page per code. */
export function kodyNumberingSource(agent: string): INumberingSource {
  return {
    name: 'kody.su',
    scope: [MOBILE_NUMBERS],
    async codes() {
      const index = await page('/mobile/', agent);
      if (!index.ok) {
        return index;
      }
      const codes = kodyCodes(index.value);
      return codes.length === 0
        ? err({ kind: 'unreadable' })
        : ok(codes.map(code => `${COUNTRY}${code}`));
    },
    async block(digits) {
      const code = digits.slice(COUNTRY.length);
      const html = await page(`/mobile/${code}`, agent);
      if (!html.ok) {
        return html;
      }
      const rows = kodyRows(code, html.value);
      if (rows === null) {
        return err({ kind: 'unreadable' });
      }
      return ok({
        digits,
        ranges: rows
          .filter(row => row.prefixes.length > 0)
          .map(row => ({
            prefixes: row.prefixes,
            operator: kodyOperator(row.operator),
            operatorName: row.operator,
            states: kodyStates(row.region),
          })),
      });
    },
  };
}
