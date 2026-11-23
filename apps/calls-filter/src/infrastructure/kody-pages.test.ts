import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { kodyOperator, kodyStates } from './kody-names';
import { kodyCodes, kodyRows, prefixesBetween } from './kody-pages';

const PAGE = readFileSync(join(__dirname, 'fixtures', 'kody-986.html'), 'utf8');

describe('the pages of kody.su', () => {
  it('lists the mobile codes the index links to, each once', () => {
    const index =
      '<a href="/mobile/900">900</a><a href="/mobile/986">986</a><a href="/mobile/900">900</a><a href="/mobile/">all</a>';
    expect(kodyCodes(index)).toEqual(['900', '986']);
  });

  it('reads each row of ranges as the prefixes it covers, with its network and region', () => {
    expect(kodyRows('986', PAGE)?.slice(0, 3)).toEqual([
      { prefixes: ['7986000'], operator: 'Безлимит', region: 'Россия' },
      { prefixes: ['7986210'], operator: 'Tele2', region: 'Россия' },
      { prefixes: ['7986211', '7986212'], operator: 'Tele2', region: 'Челябинская область' },
    ]);
  });

  it('keeps a prefix as short as the site writes it: the pool of +7 986 500 38 48 is +7 986 50', () => {
    const mts = kodyRows('986', PAGE)?.find(row => row.operator === 'МТС');
    expect(mts?.prefixes).toContain('798650');
  });

  it('turns a row of numbers from one to another into the prefixes covering them', () => {
    expect(kodyRows('986', PAGE)?.at(-1)?.prefixes).toEqual([
      '7986013500',
      '7986013501',
      '7986013502',
      '7986013503',
      '7986013504',
    ]);
    expect(prefixesBetween('0135047', '0135123')).toEqual([
      '0135047',
      '0135048',
      '0135049',
      '013505',
      '013506',
      '013507',
      '013508',
      '013509',
      '013510',
      '013511',
      '0135120',
      '0135121',
      '0135122',
      '0135123',
    ]);
  });

  it('refuses a page without its table of ranges rather than reading it as empty', () => {
    expect(kodyRows('986', '<html><body>Технические работы</body></html>')).toBeNull();
  });
});

describe('the names kody.su writes', () => {
  it('finds the app’s network for the site’s spelling of it', () => {
    expect(
      ['Tele2', 'МТС', 'СБЕРБАНК-ТЕЛЕКОМ', 'АО ГЛОНАСС', 'НТЦ ВУЛКАН"', 'EZ Mobile (Спринт)'].map(
        kodyOperator
      )
    ).toEqual(['t2', 'mts', 'sberbank-telecom', 'glonass', 'ntc-vulkan', 'ez-mobile']);
  });

  it('knows no network for a name it has never seen, so the name itself is shown', () => {
    expect(kodyOperator('ГУП ДНР "РОС"')).toBeNull();
  });

  it('finds the region, and none for the whole country', () => {
    expect(
      [
        'Челябинская область',
        'Чувашская Республика',
        'Ямало-Ненецкий АО',
        'Еврейская АО',
        'Россия',
      ].map(kodyStates)
    ).toEqual([
      ['chelyabinsk-oblast'],
      ['chuvashia'],
      ['yamalo-nenets-autonomous-okrug'],
      ['jewish-autonomous-oblast'],
      [],
    ]);
  });
});
