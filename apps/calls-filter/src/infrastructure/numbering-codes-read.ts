import type {
  TNumberingCountry,
  TNumberingOperator,
  TNumberingService,
  TNumberingState,
} from '../contexts/phone/domain/numbering/gen/numbering-codes';
import { EN_COUNTRIES } from '../texts/numbering/en-countries';
import { EN_OPERATORS } from '../texts/numbering/en-operators';
import { EN_SERVICES } from '../texts/numbering/en-services';
import { EN_STATES } from '../texts/numbering/en-states';

const STATES = new Set(Object.values(EN_STATES).flatMap(states => Object.keys(states)));

/**
 * The catalogue's codes as stored text read back: a code this app does not know — one a newer
 * table wrote, or one since dropped — reads as none, so the screens never show a missing name.
 */
export function countryOf(text: string | null): TNumberingCountry | null {
  return text !== null && Object.hasOwn(EN_COUNTRIES, text) ? (text as TNumberingCountry) : null;
}

export function operatorOf(text: string | null): TNumberingOperator | null {
  return text !== null && Object.hasOwn(EN_OPERATORS, text) ? (text as TNumberingOperator) : null;
}

export function serviceOf(text: string | null): TNumberingService | null {
  return text !== null && Object.hasOwn(EN_SERVICES, text) ? (text as TNumberingService) : null;
}

/** States are stored joined by commas: `moscow,moscow-oblast`. */
export function statesOf(text: string | null): readonly TNumberingState[] {
  return text === null || text === ''
    ? []
    : text.split(',').filter((state): state is TNumberingState => STATES.has(state));
}
