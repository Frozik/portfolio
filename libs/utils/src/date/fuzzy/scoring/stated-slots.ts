import { isNil } from 'lodash-es';

import { assertNever } from '../../../assert/assertNever';
import type { Token, TokenOf } from '../lexer/token';
import { EDateKeyword, EEdge, EPeriod, ETokenKind } from '../lexer/token';
import { ALL_SLOTS, DATE_SLOTS, ESlot, TIME_SLOTS } from '../slot';
import { isJoinedIntoDate } from './joints';
import type { IScoreboard } from './scoreboard';

const NOTHING: readonly ESlot[] = [];

const TELLS_THE_TIME: ReadonlySet<ETokenKind> = new Set([
  ETokenKind.Number,
  ETokenKind.ClockTime,
  ETokenKind.TimeKeyword,
  ETokenKind.Fraction,
]);

/** The slots a token settles on its own, leaving no room there for a number. */
export function slotsStatedBy(token: Token): readonly ESlot[] {
  switch (token.kind) {
    case ETokenKind.DateKeyword:
      return token.keyword === EDateKeyword.Now ? ALL_SLOTS : DATE_SLOTS;
    case ETokenKind.WeekdayName:
    case ETokenKind.RelativeWeekday:
    case ETokenKind.Weekend:
      return DATE_SLOTS;
    case ETokenKind.Boundary:
      return token.edge === EEdge.End && token.period === EPeriod.Day ? ALL_SLOTS : DATE_SLOTS;
    case ETokenKind.Quarter:
      return [ESlot.Month, ESlot.Day];
    case ETokenKind.MonthName:
      return [ESlot.Month];
    case ETokenKind.Ordinal:
      return [ESlot.Day];
    case ETokenKind.Year:
      return [ESlot.Year];
    case ETokenKind.TimeKeyword:
      return TIME_SLOTS;
    case ETokenKind.ClockTime:
      return [
        ESlot.Hour,
        ESlot.Minute,
        ...(isNil(token.second) ? [] : [ESlot.Second]),
        ...(isNil(token.fraction) ? [] : [ESlot.Fraction]),
      ];
    case ETokenKind.Fraction:
      return [ESlot.Fraction];
    case ETokenKind.Number:
    case ETokenKind.Offset:
    case ETokenKind.Meridiem:
    case ETokenKind.DayPart:
    case ETokenKind.ZoneOffset:
    case ETokenKind.Direction:
    case ETokenKind.Unit:
    case ETokenKind.Filler:
    case ETokenKind.Unknown:
      return NOTHING;
    default:
      return assertNever(token);
  }
}

function isWeekday({ kind }: Token): boolean {
  return kind === ETokenKind.WeekdayName || kind === ETokenKind.RelativeWeekday;
}

/**
 * Alone, a weekday tells the date: "fri". Beside a date told some other way it only
 * confirms it: "fri 21 jun" is the 21st of June that falls on a Friday.
 */
export function weekdaysOnlyConfirm(tokens: readonly Token[]): boolean {
  const toldOtherwise = tokens.filter(token => !isWeekday(token)).flatMap(slotsStatedBy);

  return (
    toldOtherwise.some(slot => DATE_SLOTS.includes(slot)) ||
    tokens.some((_token, position) => isJoinedIntoDate(tokens, position))
  );
}

function isNow(token: Token): token is TokenOf<ETokenKind.DateKeyword> {
  return token.kind === ETokenKind.DateKeyword && token.keyword === EDateKeyword.Now;
}

/** Alone, "now" is this very moment; beside a time — "now 13:00", "now 10.123" — it names only the day. */
function nowAsToday(tokens: readonly Token[]): readonly Token[] {
  return tokens.some(token => TELLS_THE_TIME.has(token.kind))
    ? tokens.map(token => (isNow(token) ? { ...token, keyword: EDateKeyword.Today } : token))
    : tokens;
}

export function tokensThatState(tokens: readonly Token[]): readonly Token[] {
  const stating = nowAsToday(tokens);
  return weekdaysOnlyConfirm(stating) ? stating.filter(token => !isWeekday(token)) : stating;
}

export function slotsStatedByWords({ tokens }: IScoreboard): readonly ESlot[] {
  return tokensThatState(tokens).flatMap(slotsStatedBy);
}
