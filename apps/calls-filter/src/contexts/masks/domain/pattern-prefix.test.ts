import type { IDialingRegion, TCountryCode } from '../../phone/domain/dialing-region';
import { parseNumberMask } from './number-mask';
import { canonicalNumberPattern } from './number-mask-canonical';
import { patternPrefix } from './pattern-prefix';

const RUSSIA: IDialingRegion = {
  country: 'RU' as TCountryCode,
  callingCode: '7',
  nationalPrefix: '8',
};

function prefixOf(source: string) {
  const mask = parseNumberMask(source);
  if (!mask.ok) {
    throw new Error(source);
  }
  const canonical = canonicalNumberPattern(mask.value, RUSSIA);
  return canonical.ok ? patternPrefix(canonical.value) : 'not-canonical';
}

describe('the prefix a number mask stands for', () => {
  it('is the whole number for an exact one', () => {
    expect(prefixOf('+7 986 500 38 48')).toEqual({ digits: '79865003848', exact: true });
  });

  it('is the digits before a closing star: a pool', () => {
    expect(prefixOf('+7 986 50*')).toEqual({ digits: '798650', exact: false });
  });

  it('reads a national mask in the home country’s international digits', () => {
    expect(prefixOf('8 986 50*')).toEqual({ digits: '798650', exact: false });
  });

  it('is none for a mask with a wildcard before its end', () => {
    expect([prefixOf('+7 986 ... .. 48'), prefixOf('+7 986 5*48')]).toEqual([null, null]);
  });
});
