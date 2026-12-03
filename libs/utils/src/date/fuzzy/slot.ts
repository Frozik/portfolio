export enum ESlot {
  Year = 'year',
  Month = 'month',
  Day = 'day',
  Hour = 'hour',
  Minute = 'minute',
  Second = 'second',
  /** The part of the second below it, in nanoseconds: `.5` and `.500` alike are 500 000 000. */
  Fraction = 'fraction',
}

export const DATE_SLOTS: readonly ESlot[] = [ESlot.Year, ESlot.Month, ESlot.Day];

export const TIME_SLOTS: readonly ESlot[] = [
  ESlot.Hour,
  ESlot.Minute,
  ESlot.Second,
  ESlot.Fraction,
];

export const ALL_SLOTS: readonly ESlot[] = [...DATE_SLOTS, ...TIME_SLOTS];

export type SlotValues = Readonly<Partial<Record<ESlot, number>>>;
