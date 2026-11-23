import { numberingDetailsOf } from './numbering-details';
import type { INumberingEntry } from './numbering-entry';

const NOTHING = { country: null, operator: null, operatorName: null, states: [], service: null };
const RUSSIA: INumberingEntry = { ...NOTHING, prefix: '7', country: 'RU' };
const BEELINE: INumberingEntry = {
  ...NOTHING,
  prefix: '7963',
  country: 'RU',
  operator: 'beeline',
  states: ['moscow', 'moscow-oblast'],
};
const KIROV: INumberingEntry = {
  ...NOTHING,
  prefix: '7963000',
  country: 'RU',
  states: ['kirov-oblast'],
};
const FREEPHONE: INumberingEntry = {
  ...NOTHING,
  prefix: '800',
  service: 'international-freephone',
};

describe('what a number says about itself', () => {
  it('takes the deepest region and keeps the operator a wider mask named', () => {
    expect(numberingDetailsOf([RUSSIA, BEELINE, KIROV])).toEqual({
      country: 'RU',
      states: ['kirov-oblast'],
      operator: 'beeline',
      operatorName: null,
      operatorPool: '7963',
      service: null,
    });
  });

  it('knows only the country when nothing deeper covers the number', () => {
    expect(numberingDetailsOf([RUSSIA])).toEqual({
      country: 'RU',
      states: [],
      operator: null,
      operatorName: null,
      operatorPool: null,
      service: null,
    });
  });

  it('takes as the operator’s pool the range that names the operator, not a deeper one naming a region', () => {
    expect(numberingDetailsOf([RUSSIA, BEELINE, KIROV])?.operatorPool).toBe('7963');
  });

  it('names a service that belongs to no country', () => {
    expect(numberingDetailsOf([FREEPHONE])?.service).toBe('international-freephone');
  });

  it('knows nothing of a number no country code covers', () => {
    expect(numberingDetailsOf([])).toBeNull();
  });
});
