import type { TNumberingOperator } from '../contexts/phone/domain/numbering/gen/numbering-codes';
import type { TNumberingStateCode } from '../contexts/phone/domain/numbering/numbering-details';
import { RU_OPERATORS } from '../texts/numbering/ru-operators';
import { RU_STATES } from '../texts/numbering/ru-states';

/** kody.su's name for the whole country: a range given to no one region. */
const WHOLE_COUNTRY = 'РОССИЯ';
const LEGAL_FORM = /^(?:АО|ПАО|ООО|ЗАО|КОМПАНИЯ)\s+/;
const BRACKETS = /\s*\([^)]*\)?/g;
const QUOTES = /["«»]/g;
/** Ours write the region's second name after a dash: «Чувашская Республика — Чувашия». */
const SECOND_NAME = /\s+—.*$/;
const AUTONOMOUS_OKRUG = /\sАО$/;
const AUTONOMOUS_OBLAST = /^ЕВРЕЙСКАЯ АО$/;

/** Names the site writes its own way, keyed as `keyOf` writes them. */
const OPERATOR_ALIASES: Readonly<Record<string, TNumberingOperator>> = {
  TELE2: 't2',
  'EXPRESS MOBILE': 'express-mobile',
  VOENTELECOM: 'voentelecom',
  'ИРИДИУМ КОММЬЮНИКЕШЕНС': 'iridium',
  КТК: 'ktk-telecom',
  'МСН ТЕЛЕКОМ': 'mcn-telecom',
};
const STATE_ALIASES: Readonly<Record<string, TNumberingStateCode>> = {
  'РЕСПУБЛИКА УДМУРТИЯ': 'udmurtia',
};

function keyOf(name: string): string {
  return name
    .toUpperCase()
    .replace(BRACKETS, '')
    .replace(QUOTES, '')
    .replace(LEGAL_FORM, '')
    .replace(SECOND_NAME, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function regionKeyOf(name: string): string {
  return keyOf(name)
    .replace(AUTONOMOUS_OBLAST, 'ЕВРЕЙСКАЯ АВТОНОМНАЯ ОБЛАСТЬ')
    .replace(AUTONOMOUS_OKRUG, ' АВТОНОМНЫЙ ОКРУГ');
}

const OPERATORS = new Map<string, TNumberingOperator>([
  ...(Object.entries(RU_OPERATORS) as [TNumberingOperator, string][]).map(
    ([code, name]) => [keyOf(name), code] as const
  ),
  ...Object.entries(OPERATOR_ALIASES),
]);
const STATES = new Map<string, TNumberingStateCode>([
  ...(Object.entries(RU_STATES.RU) as [TNumberingStateCode, string][]).map(
    ([code, name]) => [regionKeyOf(name), code] as const
  ),
  ...Object.entries(STATE_ALIASES),
]);

/** The network's code for a name as kody.su writes it; `null` for one the app does not know. */
export function kodyOperator(name: string): TNumberingOperator | null {
  return OPERATORS.get(keyOf(name)) ?? null;
}

/** The region's code for its name on kody.su; none for the whole country or a name not known. */
export function kodyStates(region: string): readonly TNumberingStateCode[] {
  const key = regionKeyOf(region);
  if (key === WHOLE_COUNTRY) {
    return [];
  }
  const state = STATES.get(key);
  return state === undefined ? [] : [state];
}
