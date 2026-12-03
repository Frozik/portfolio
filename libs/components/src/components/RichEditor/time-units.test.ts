import { Temporal } from 'temporal-polyfill';

import { editUnitText, stepUnit, typeIntoUnit } from './time-units';

const NOON = Temporal.PlainTime.from('12:00');

describe('typing into a unit of the time', () => {
  it('fills the unit as the digits come and is complete once no further digit fits', () => {
    expect(typeIntoUnit(NOON, 'hour', '1')).toMatchObject({ digits: '1', complete: false });
    expect(typeIntoUnit(NOON, 'hour', '15')).toMatchObject({ digits: '', complete: true });
    expect(typeIntoUnit(NOON, 'hour', '15').time.toString()).toBe('15:00:00');
  });

  it('is complete after one digit that could not lead a two-digit value', () => {
    const typed = typeIntoUnit(NOON, 'minute', '7');
    expect(typed.complete).toBe(true);
    expect(typed.time.toString()).toBe('12:07:00');
  });

  it('stops a number too large for the unit at its last value', () => {
    expect(typeIntoUnit(NOON, 'hour', '25').time.hour).toBe(23);
  });

  it('takes three digits for each of milli, micro and nano', () => {
    const milli = typeIntoUnit(NOON, 'millisecond', '12');
    expect(milli.complete).toBe(false);
    const micro = typeIntoUnit(milli.time, 'microsecond', '456');
    expect(micro.complete).toBe(true);
    expect(typeIntoUnit(micro.time, 'nanosecond', '789').time.toString()).toBe(
      '12:00:00.012456789'
    );
  });
});

describe('stepping a unit of the time', () => {
  it('wraps within the unit without carrying into the next one, however far it steps', () => {
    expect(stepUnit(NOON, 'nanosecond', -1).toString()).toBe('12:00:00.000000999');
    expect(stepUnit(NOON, 'minute', 125).toString()).toBe('12:05:00');
  });
});

describe('editing the text of a unit', () => {
  it('starts the value anew with a digit typed after the last one of a full field', () => {
    expect(editUnitText('157', 3, 'minute')).toEqual({ digits: '7', caret: 1 });
  });

  it('overtypes the digit after the caret inside a full field', () => {
    expect(editUnitText('125', 1, 'minute')).toEqual({ digits: '15', caret: 1 });
    expect(editUnitText('1923', 2, 'millisecond')).toEqual({ digits: '193', caret: 2 });
  });

  it('takes a field that is not full, or a digit taken back, as it is', () => {
    expect(editUnitText('1', 1, 'minute')).toEqual({ digits: '1', caret: 1 });
    expect(editUnitText('12', 2, 'millisecond')).toEqual({ digits: '12', caret: 2 });
  });

  it('keeps only digits', () => {
    expect(editUnitText('1a2', 3, 'millisecond')).toEqual({ digits: '12', caret: 2 });
  });
});
