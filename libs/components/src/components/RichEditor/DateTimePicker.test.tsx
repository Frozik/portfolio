import { ETimeResolution } from '@frozik/utils/date/constants';
import type { DateTimeParseResult, IParseContext } from '@frozik/utils/date/fuzzy/types';
import { act, fireEvent, render } from '@testing-library/react';
import { isNil } from 'lodash-es';
import { useState } from 'react';
import { Temporal } from 'temporal-polyfill';

import { pretendCoarsePointer } from '../../hooks/coarse-pointer.test-helper';
import { POPUP_RETRACT_DELAY_MS } from '../popup/PopupDrawer';
import { DateTimePicker } from './DateTimePicker';
import { blurEditor, editorOf, focusEditor, typeInto } from './editor-test-helpers.test-helper';

const TIME_ZONE = 'UTC';
const TODAY = Temporal.PlainDate.from('2026-03-10');
const NOW = Temporal.Instant.from('2026-03-10T09:30:00Z');

function getNow(): Temporal.Instant {
  return NOW;
}

function parseIsoDate(text: string): DateTimeParseResult {
  try {
    return {
      success: true,
      value: Temporal.PlainDate.from(text).toZonedDateTime({ timeZone: TIME_ZONE }),
    };
  } catch {
    return { success: false, reason: 'not a date' };
  }
}

function parseIsoDateTime(text: string): DateTimeParseResult {
  return {
    success: true,
    value: Temporal.PlainDateTime.from(text).toZonedDateTime(TIME_ZONE),
  };
}

function parseWithContext(text: string, _context: IParseContext): DateTimeParseResult {
  return parseIsoDate(text);
}

function ControlledPicker({
  initial,
  onValueChange,
  disabled = false,
  nativePicker,
  timeResolution,
}: {
  readonly initial: Temporal.ZonedDateTime | undefined;
  readonly onValueChange: (value: Temporal.ZonedDateTime | undefined) => void;
  readonly disabled?: boolean;
  readonly nativePicker?: 'auto' | 'always' | 'never';
  readonly timeResolution?: ETimeResolution;
}) {
  const [value, setValue] = useState(initial);
  const handleChange = (next: Temporal.ZonedDateTime | undefined) => {
    setValue(next);
    onValueChange(next);
  };
  return (
    <DateTimePicker
      value={value}
      onValueChange={handleChange}
      timeZone={TIME_ZONE}
      getNow={getNow}
      onParseInput={parseIsoDate}
      today={TODAY}
      disabled={disabled}
      nativePicker={nativePicker}
      timeResolution={timeResolution}
    />
  );
}

function drawerOf(): HTMLElement {
  const drawer = document.querySelector('[aria-label="Date picker"]')?.parentElement;
  if (isNil(drawer)) {
    throw new Error('no popup rendered');
  }
  return drawer;
}

function handleOf(root: ParentNode): HTMLElement {
  const handle = root.querySelector<HTMLElement>('[aria-label="Calendar popup"]');
  if (isNil(handle)) {
    throw new Error('no popup handle rendered');
  }
  return handle;
}

function sheetOf(): HTMLDialogElement | null {
  return document.querySelector<HTMLDialogElement>('dialog');
}

/** The tab under the field, as opposed to the sheet's own handle. */
function tabOf(): HTMLElement {
  const tab = [...document.querySelectorAll<HTMLElement>('[aria-label="Calendar popup"]')].find(
    handle => isNil(handle.closest('dialog'))
  );
  if (isNil(tab)) {
    throw new Error('no tab rendered');
  }
  return tab;
}

function selectAll(editor: HTMLElement) {
  return { start: 0, end: (editor.textContent ?? '').length };
}

/** A keystroke in a text field with the caret at its end, as the browser reports it. */
function typeDigit(digit: string): void {
  const input = document.activeElement;
  if (!(input instanceof HTMLInputElement)) {
    throw new Error('no text field has the keyboard');
  }
  fireEvent.change(input, { target: { value: `${input.value}${digit}` } });
}

function eraseDigit(): void {
  const input = document.activeElement;
  if (!(input instanceof HTMLInputElement)) {
    throw new Error('no text field has the keyboard');
  }
  fireEvent.change(input, { target: { value: input.value.slice(0, -1) } });
}

function letTimePass(milliseconds: number): void {
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
}

describe('DateTimePicker', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('commits the typed date once when the field loses focus', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker initial={undefined} onValueChange={onValueChange} />
    );
    const editor = editorOf(container);

    typeInto(editor, { data: '2026-01-02', selection: { start: 0, end: 0 } });
    blurEditor(editor);

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0][0]?.toPlainDate().toString()).toBe('2026-01-02');
    expect(editor.textContent).toBe('2026-01-02');
  });

  it.each<[string, ETimeResolution | undefined, boolean, string]>([
    ['minutes', undefined, true, '2026-01-02T10:15:00'],
    ['seconds', ETimeResolution.Seconds, true, '2026-01-02T10:15:59'],
    ['milliseconds', ETimeResolution.Milliseconds, true, '2026-01-02T10:15:59.999'],
    ['microseconds', ETimeResolution.Microseconds, true, '2026-01-02T10:15:59.999999'],
    ['nanoseconds', ETimeResolution.Nanoseconds, true, '2026-01-02T10:15:59.999999999'],
    ['the day, without a time', undefined, false, '2026-01-02T00:00:00'],
  ])(
    'cuts what is typed down to %s, the finest the picker shows, without rounding up',
    (_resolution, timeResolution, showTime, expected) => {
      const onValueChange = vi.fn();
      const { container } = render(
        <DateTimePicker
          value={undefined}
          onValueChange={onValueChange}
          timeZone={TIME_ZONE}
          getNow={getNow}
          onParseInput={parseIsoDateTime}
          today={TODAY}
          showTime={showTime}
          timeResolution={timeResolution}
        />
      );
      const editor = editorOf(container);

      typeInto(editor, { data: '2026-01-02T10:15:59.999999999', selection: { start: 0, end: 0 } });
      blurEditor(editor);

      expect(onValueChange.mock.calls[0][0]?.toPlainDateTime().toString()).toBe(expected);
    }
  );

  it('Enter emits the parsed value exactly once', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker initial={undefined} onValueChange={onValueChange} />
    );
    const editor = editorOf(container);

    typeInto(editor, { data: '2026-01-02', selection: { start: 0, end: 0 } });
    fireEvent.keyDown(editor, { key: 'Enter' });

    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('Escape drops the typed text, clears the error and emits nothing', () => {
    const onValueChange = vi.fn();
    const initial = Temporal.PlainDate.from('2026-01-02').toZonedDateTime({ timeZone: TIME_ZONE });
    const { container } = render(
      <ControlledPicker initial={initial} onValueChange={onValueChange} />
    );
    const editor = editorOf(container);

    typeInto(editor, { data: 'garbage', selection: selectAll(editor) });
    fireEvent.keyDown(editor, { key: 'Escape' });

    expect(onValueChange).not.toHaveBeenCalled();
    expect(editor.textContent).toBe('2026-01-02');
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });

  it('keeps invalid text visible with an error after blur', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker initial={undefined} onValueChange={onValueChange} />
    );
    const editor = editorOf(container);

    typeInto(editor, { data: 'garbage', selection: { start: 0, end: 0 } });
    blurEditor(editor);

    expect(onValueChange).not.toHaveBeenCalled();
    expect(editor.textContent).toBe('garbage');
    expect(container.querySelector('[role="alert"]')?.textContent).toBe('not a date');
  });

  it('refuses to draw itself in a time zone that does not exist', () => {
    const reactReport = vi.spyOn(console, 'error').mockReturnValue(undefined);

    expect(() =>
      render(<DateTimePicker timeZone="Europe/Berln" getNow={getNow} onParseInput={parseIsoDate} />)
    ).toThrow('DateTimePicker: unknown time zone "Europe/Berln"');

    reactReport.mockRestore();
  });

  it('hands the text to the parser with the moment of its clock and its own zone', () => {
    const onParseInput = vi.fn(parseWithContext);
    const { container } = render(
      <DateTimePicker timeZone="Pacific/Auckland" getNow={getNow} onParseInput={onParseInput} />
    );
    const editor = editorOf(container);

    typeInto(editor, { data: '2026-01-02', selection: { start: 0, end: 0 } });
    blurEditor(editor);

    expect(onParseInput).toHaveBeenCalledExactlyOnceWith('2026-01-02', {
      now: NOW,
      timeZone: 'Pacific/Auckland',
    });
  });

  it('asks the clock when the text is read, not when the picker was drawn', () => {
    const later = NOW.add({ hours: 2 });
    const clock = vi.fn(getNow);
    const onParseInput = vi.fn(parseWithContext);
    const { container } = render(
      <DateTimePicker timeZone={TIME_ZONE} getNow={clock} onParseInput={onParseInput} />
    );
    const editor = editorOf(container);

    clock.mockReturnValue(later);
    typeInto(editor, { data: '2026-01-02', selection: { start: 0, end: 0 } });
    blurEditor(editor);

    expect(onParseInput).toHaveBeenCalledExactlyOnceWith('2026-01-02', {
      now: later,
      timeZone: TIME_ZONE,
    });
  });

  it('takes today from its clock when no day is given, so a clock in the past moves the whole picker', () => {
    const onValueChange = vi.fn();
    const inThePast = () => Temporal.Instant.from('2019-07-04T22:30:00Z');
    const { container } = render(
      <DateTimePicker
        timeZone="Pacific/Auckland"
        getNow={inThePast}
        onParseInput={parseIsoDate}
        onValueChange={onValueChange}
      />
    );
    const editor = editorOf(container);

    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'ArrowUp' });

    expect(onValueChange.mock.calls[0][0]?.toPlainDate().toString()).toBe('2019-07-06');
  });

  it('steps the date with the arrow keys from today when empty', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker initial={undefined} onValueChange={onValueChange} />
    );
    const editor = editorOf(container);
    focusEditor(editor);

    fireEvent.keyDown(editor, { key: 'ArrowUp' });

    expect(onValueChange.mock.calls[0][0]?.toPlainDate().toString()).toBe('2026-03-11');
  });

  it('does not open the calendar or take focus while disabled', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker initial={undefined} onValueChange={onValueChange} disabled />
    );
    const editor = editorOf(container);

    focusEditor(editor);

    expect(editor.hasAttribute('tabindex')).toBe(false);
    expect(editor.getAttribute('contenteditable')).toBe('false');
    expect(document.querySelector('[aria-label="Date picker"]')).toBeNull();
  });

  it('Tab moves the keyboard into the calendar, arrows walk the days and Enter picks one', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker initial={undefined} onValueChange={onValueChange} />
    );
    const editor = editorOf(container);
    focusEditor(editor);

    fireEvent.keyDown(editor, { key: 'Tab' });
    const activeCell = () => document.activeElement;
    expect(activeCell()?.getAttribute('aria-label')).toBe('March 10, 2026');

    fireEvent.keyDown(activeCell() as Element, { key: 'ArrowRight' });
    fireEvent.keyDown(activeCell() as Element, { key: 'ArrowDown' });
    expect(activeCell()?.getAttribute('aria-label')).toBe('March 18, 2026');

    fireEvent.keyDown(activeCell() as Element, { key: 'Enter' });

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0][0]?.toPlainDate().toString()).toBe('2026-03-18');
    expect(document.activeElement).toBe(editor);
    expect(editor.textContent).toBe('2026-03-18');
  });

  it('walks into the next month and back to the field with Shift+Tab', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker initial={undefined} onValueChange={onValueChange} />
    );
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'ArrowDown', altKey: true });

    fireEvent.keyDown(document.activeElement as Element, { key: 'PageDown' });
    expect(document.activeElement?.getAttribute('aria-label')).toBe('April 10, 2026');
    expect(document.querySelector('[aria-live="polite"]')?.textContent).toBe('April 2026');

    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab', shiftKey: true });

    expect(document.activeElement).toBe(editor);
  });

  it('shows only the edge of the popup on focus and pulls it out while the mouse is over it', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    focusEditor(editorOf(container));
    const drawer = drawerOf();

    expect(drawer.hasAttribute('data-expanded')).toBe(false);

    fireEvent.pointerEnter(drawer, { pointerType: 'mouse' });
    expect(drawer.hasAttribute('data-expanded')).toBe(true);
  });

  it('stays out for a moment after the mouse leaves, then slides back', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    focusEditor(editorOf(container));
    const drawer = drawerOf();
    fireEvent.pointerEnter(drawer, { pointerType: 'mouse' });
    vi.useFakeTimers();

    fireEvent.pointerLeave(drawer, { pointerType: 'mouse' });
    letTimePass(POPUP_RETRACT_DELAY_MS - 1);
    expect(drawer.hasAttribute('data-expanded')).toBe(true);

    letTimePass(1);
    expect(drawer.hasAttribute('data-expanded')).toBe(false);
  });

  it('stays out when the mouse comes back before the moment is over', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    focusEditor(editorOf(container));
    const drawer = drawerOf();
    fireEvent.pointerEnter(drawer, { pointerType: 'mouse' });
    vi.useFakeTimers();

    fireEvent.pointerLeave(drawer, { pointerType: 'mouse' });
    letTimePass(POPUP_RETRACT_DELAY_MS - 1);
    fireEvent.pointerEnter(drawer, { pointerType: 'mouse' });
    letTimePass(POPUP_RETRACT_DELAY_MS * 2);

    expect(drawer.hasAttribute('data-expanded')).toBe(true);
  });

  it('keeps the popup pulled out while the keyboard is inside it', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    const editor = editorOf(container);
    focusEditor(editor);

    fireEvent.keyDown(editor, { key: 'Tab' });
    expect(drawerOf().hasAttribute('data-expanded')).toBe(true);
    vi.useFakeTimers();

    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
    letTimePass(POPUP_RETRACT_DELAY_MS);

    expect(drawerOf().hasAttribute('data-expanded')).toBe(false);
  });

  it('a tap keeps the popup pulled out, since a touch never hovers', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    focusEditor(editorOf(container));
    const drawer = drawerOf();

    fireEvent.pointerEnter(drawer, { pointerType: 'touch' });
    fireEvent.pointerLeave(drawer, { pointerType: 'touch' });
    expect(drawer.hasAttribute('data-expanded')).toBe(false);

    fireEvent.click(handleOf(drawer));

    expect(drawer.hasAttribute('data-expanded')).toBe(true);
  });

  it('on touch the handle opens the calendar as a sheet from the bottom of the screen', () => {
    pretendCoarsePointer();
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker initial={undefined} onValueChange={onValueChange} />
    );
    const editor = editorOf(container);
    focusEditor(editor);
    expect(sheetOf()?.open).toBe(false);
    expect(document.querySelector('[data-expanded]')).toBeNull();

    fireEvent.click(tabOf());

    const sheet = sheetOf();
    expect(sheet?.open).toBe(true);
    expect(sheet?.querySelector('[aria-label="Days of the month"]')).not.toBeNull();
    expect(document.activeElement).not.toBe(editor);
    expect(() => tabOf()).toThrow('no tab rendered');

    fireEvent.click(sheet?.querySelector('[aria-label="March 18, 2026"]') as Element);
    expect(onValueChange.mock.calls[0][0]?.toPlainDate().toString()).toBe('2026-03-18');
    expect(editor.textContent).toBe('2026-03-18');
    expect(sheet?.open).toBe(true);

    fireEvent.click(handleOf(sheet as ParentNode));

    expect(sheet?.open).toBe(false);
    expect(document.activeElement).not.toBe(editor);
  });

  it('a tap on the backdrop or Escape shuts the sheet, and the tab goes with the blurred field', () => {
    pretendCoarsePointer();
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.click(tabOf());
    const sheet = sheetOf() as HTMLDialogElement;
    expect(sheet.open).toBe(true);

    fireEvent.click(sheet);
    expect(sheet.open).toBe(false);
    expect(() => tabOf()).toThrow('no tab rendered');

    focusEditor(editor);
    fireEvent.click(tabOf());
    expect(sheet.open).toBe(true);
    act(() => {
      sheet.close();
    });
    expect(sheet.open).toBe(false);

    focusEditor(editor);
    fireEvent.click(tabOf());
    expect(sheet.open).toBe(true);
  });

  it('shows six weeks for every month, so the popup keeps its size while months are browsed', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    focusEditor(editorOf(container));
    const dayCount = () => document.querySelectorAll('button[aria-pressed]').length;
    const daysInSixWeeks = 42;

    expect(dayCount()).toBe(daysInSixWeeks);

    fireEvent.click(document.querySelector('[aria-label="Previous month"]') as Element);

    expect(document.querySelector('[aria-live="polite"]')?.textContent).toBe('February 2026');
    expect(dayCount()).toBe(daysInSixWeeks);
  });

  it('Tab from the days reaches the time spinner, arrows step it and Tab leaves the picker', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <>
        <ControlledPicker initial={undefined} onValueChange={onValueChange} />
        <button type="button">after</button>
      </>
    );
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'Tab' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });

    const hours = document.activeElement;
    expect(hours?.getAttribute('aria-label')).toBe('Hours');
    fireEvent.keyDown(hours as Element, { key: 'ArrowUp' });
    expect(onValueChange.mock.calls[0][0]?.toPlainTime().toString()).toBe('01:00:00');

    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowRight' });
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Minutes');

    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });
    expect(document.activeElement?.textContent).toBe('after');
  });

  it('steps the nanoseconds of the time when the resolution reaches them, and shows them in the field', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker
        initial={undefined}
        onValueChange={onValueChange}
        timeResolution={ETimeResolution.Nanoseconds}
      />
    );
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'Tab' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });
    const units = [...document.querySelectorAll('[role="spinbutton"]')].map(unit =>
      unit.getAttribute('aria-valuemax')
    );
    for (const _unit of units.slice(1)) {
      fireEvent.keyDown(document.activeElement as Element, { key: 'Enter' });
    }
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowUp' });

    expect(units).toEqual(['23', '59', '59', '999', '999', '999']);
    expect(onValueChange.mock.lastCall?.[0]?.toPlainTime().toString()).toBe('00:00:00.000000001');
    expect(editor.textContent).toBe('2026-03-10 00:00:00.000000001');
  });

  it('takes digits typed into a spinner and hands the keyboard on once a unit is full', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker initial={undefined} onValueChange={onValueChange} />
    );
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'Tab' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });

    typeDigit('1');
    typeDigit('5');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Minutes');
    typeDigit('7');

    expect(onValueChange.mock.lastCall?.[0]?.toPlainTime().toString()).toBe('15:07:00');
  });

  it('replaces the value with the first digit typed and lets Backspace take digits back', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker
        initial={undefined}
        onValueChange={onValueChange}
        timeResolution={ETimeResolution.Milliseconds}
      />
    );
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'Tab' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });
    for (const _unit of ['minute', 'second', 'millisecond']) {
      fireEvent.keyDown(document.activeElement as Element, { key: 'Enter' });
    }
    const milliseconds = document.activeElement as HTMLInputElement;

    typeDigit('4');
    typeDigit('2');
    expect(milliseconds.value).toBe('42');
    eraseDigit();
    expect(milliseconds.value).toBe('4');
    expect(onValueChange.mock.lastCall?.[0]?.toPlainTime().millisecond).toBe(4);
  });

  it('lets the arrows move the caret and crosses to the neighbouring unit only from its edge', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'Tab' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });
    const hours = document.activeElement as HTMLInputElement;
    typeDigit('1');
    typeDigit('5');
    hours.focus();

    hours.setSelectionRange(1, 1);
    expect(fireEvent.keyDown(hours, { key: 'ArrowRight' })).toBe(true);
    expect(document.activeElement).toBe(hours);

    hours.setSelectionRange(2, 2);
    fireEvent.keyDown(hours, { key: 'ArrowRight' });
    const minutes = document.activeElement as HTMLInputElement;
    expect(minutes.getAttribute('aria-label')).toBe('Minutes');
    expect(minutes.selectionStart).toBe(0);

    fireEvent.keyDown(minutes, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(hours);
    expect(hours.selectionStart).toBe(2);
  });

  it('overtypes the digit after the caret and stays in the unit while the caret is inside it', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker initial={undefined} onValueChange={onValueChange} />
    );
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'Tab' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });
    const hours = document.activeElement as HTMLInputElement;

    hours.setSelectionRange(0, 0);
    fireEvent.change(hours, { target: { value: '100', selectionStart: 1, selectionEnd: 1 } });

    expect(onValueChange.mock.lastCall?.[0]?.toPlainTime().hour).toBe(10);
    expect(document.activeElement).toBe(hours);
    expect(hours.selectionStart).toBe(1);
  });

  it('empties a unit at zero while it has the keyboard and shows its zeros again once left untouched', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'Tab' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });
    const hours = document.activeElement as HTMLInputElement;
    expect(hours.value).toBe('');

    fireEvent.keyDown(hours, { key: 'Enter' });
    const minutes = document.activeElement as HTMLInputElement;
    expect(minutes.value).toBe('');
    expect(hours.value).toBe('00');
  });

  it('keeps a unit that is not zero as it is when it takes the keyboard', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'Tab' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });
    typeDigit('1');
    typeDigit('5');

    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowLeft' });

    expect((document.activeElement as HTMLInputElement).value).toBe('15');
  });

  it('Tab moves the keyboard to the next unit of the time and out of the picker from the last one', () => {
    const { container } = render(
      <>
        <ControlledPicker
          initial={undefined}
          onValueChange={vi.fn()}
          timeResolution={ETimeResolution.Seconds}
        />
        <button type="button">after</button>
      </>
    );
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'Tab' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });

    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Minutes');
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Seconds');
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab', shiftKey: true });
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Minutes');
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });
    expect(document.activeElement?.textContent).toBe('after');
  });

  it('Enter moves the keyboard to the next unit of the time, and from the last back to the first', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'Tab' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });

    fireEvent.keyDown(document.activeElement as Element, { key: 'Enter' });
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Minutes');
    fireEvent.keyDown(document.activeElement as Element, { key: 'Enter' });
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Hours');
  });

  it('steps a spinner dragged up and takes a press that does not move for a tap that focuses it', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker
        initial={undefined}
        onValueChange={onValueChange}
        timeResolution={ETimeResolution.Milliseconds}
      />
    );
    focusEditor(editorOf(container));
    const milliseconds = document.querySelector<HTMLElement>(
      '[role="spinbutton"][aria-valuemax="999"]'
    );
    if (isNil(milliseconds)) {
      throw new Error('no millisecond spinner rendered');
    }

    fireEvent.pointerDown(milliseconds, { pointerId: 1, button: 0, clientY: 100 });
    fireEvent.pointerMove(milliseconds, { pointerId: 1, clientY: 60 });
    fireEvent.pointerUp(milliseconds, { pointerId: 1, clientY: 60 });
    expect(onValueChange.mock.lastCall?.[0]?.toPlainTime().millisecond).toBeGreaterThan(0);
    expect(document.activeElement).not.toBe(milliseconds);

    fireEvent.pointerDown(milliseconds, { pointerId: 1, button: 0, clientY: 100 });
    fireEvent.pointerUp(milliseconds, { pointerId: 1, clientY: 101 });
    expect(document.activeElement).toBe(milliseconds);
  });

  it('Escape inside the popup returns the keyboard to the field', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'Tab' });
    expect(document.activeElement).not.toBe(editor);

    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });

    expect(document.activeElement).toBe(editor);
  });

  it('commits the value picked through the native input', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ControlledPicker initial={undefined} onValueChange={onValueChange} nativePicker="always" />
    );
    const native = container.querySelector<HTMLInputElement>('input[type="datetime-local"]');
    if (native === null) {
      throw new Error('native input not rendered');
    }

    act(() => {
      fireEvent.change(native, { target: { value: '2026-05-06T07:08' } });
    });

    expect(onValueChange.mock.calls[0][0]?.toString()).toBe('2026-05-06T07:08:00+00:00[UTC]');
    expect(editorOf(container).textContent).toBe('2026-05-06 07:08');
  });

  it('renders no native picker for fine pointers by default', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);

    expect(container.querySelector('input[type="datetime-local"]')).toBeNull();
  });

  it('keeps the keyboard in the field when the popup reopens after a keyboard visit', () => {
    const { container } = render(<ControlledPicker initial={undefined} onValueChange={vi.fn()} />);
    const editor = editorOf(container);
    focusEditor(editor);
    fireEvent.keyDown(editor, { key: 'Tab' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
    blurEditor(editor);

    focusEditor(editor);

    expect(document.activeElement).toBe(editor);
    expect(document.querySelector('[aria-label="Date picker"]')).not.toBeNull();
  });
});
