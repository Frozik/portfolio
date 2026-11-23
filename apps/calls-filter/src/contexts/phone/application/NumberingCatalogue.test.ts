import type { TE164Digits } from '../domain/caller';
import type { INumberingLookup } from '../domain/ports/numbering-catalogue';
import { NumberingCatalogue } from './NumberingCatalogue';

const MOBILE = '79151234567' as TE164Digits;
const NONE = { country: null, operator: null, operatorName: null, states: [], service: null };

function catalogueOf(lookup: Partial<INumberingLookup>) {
  const errors: string[] = [];
  const asked: (readonly TE164Digits[])[] = [];
  const catalogue = new NumberingCatalogue({
    numberingLookup: {
      prepare: async () => {},
      sources: async () => [],
      entriesFor: async numbers => {
        asked.push(numbers);
        return [
          { ...NONE, prefix: '7', country: 'RU' },
          { ...NONE, prefix: '7915', operator: 'mts' },
        ];
      },
      ...lookup,
    },
    diagnostics: { log: (_level, _category, event) => errors.push(event), latest: () => [] },
  });
  return { catalogue, errors, asked };
}

describe('the numbering catalogue in the app', () => {
  it('knows nothing of a number until it is looked up, then where it is from', async () => {
    const { catalogue } = catalogueOf({});
    const before = catalogue.detailsOf(MOBILE);
    await catalogue.learn([MOBILE]);
    expect([before, catalogue.detailsOf(MOBILE)]).toEqual([
      null,
      {
        country: 'RU',
        states: [],
        operator: 'mts',
        operatorName: null,
        operatorPool: '7915',
        service: null,
      },
    ]);
  });

  it('looks a number up once, however often the screens ask for it', async () => {
    const { catalogue, asked } = catalogueOf({});
    await catalogue.learn([MOBILE, MOBILE]);
    await catalogue.learn([MOBILE]);
    expect(asked).toEqual([[MOBILE]]);
  });

  it('records a catalogue that cannot be filled, and goes on without it', async () => {
    const { catalogue, errors } = catalogueOf({ prepare: () => Promise.reject(new Error('gone')) });
    await catalogue.learn([MOBILE]);
    expect([catalogue.detailsOf(MOBILE), errors]).toEqual([null, ['numbering-catalogue-failed']]);
  });
});
