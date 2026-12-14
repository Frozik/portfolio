import { afterEach, describe, expect, it, vi } from 'vitest';

import type { KeyBinding } from './key-bindings';
import { attachKeyBindings } from './key-bindings';

function press(
  key: string,
  init: KeyboardEventInit = {},
  target: EventTarget = document.body
): void {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  );
}

describe('key bindings', () => {
  let detach: VoidFunction = () => {};

  afterEach(() => {
    detach();
    document.body.replaceChildren();
  });

  function bind(bindings: readonly KeyBinding[]): void {
    detach = attachKeyBindings(bindings);
  }

  it('runs the binding of the pressed key and keeps the key from the browser', () => {
    const run = vi.fn();
    bind([{ key: 'Delete', run }]);
    const event = new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true });

    document.body.dispatchEvent(event);

    expect(run).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(true);
  });

  it('tells a key with Shift from the same key without it', () => {
    const pan = vi.fn();
    const rotate = vi.fn();
    bind([
      { key: 'ArrowLeft', run: pan },
      { key: 'ArrowLeft', shift: true, run: rotate },
    ]);

    press('ArrowLeft');
    press('ArrowLeft', { shiftKey: true });

    expect(pan).toHaveBeenCalledOnce();
    expect(rotate).toHaveBeenCalledOnce();
  });

  it('fires a held key again only when the binding repeats', () => {
    const remove = vi.fn();
    const pan = vi.fn();
    bind([
      { key: 'Backspace', run: remove },
      { key: 'ArrowUp', repeats: true, run: pan },
    ]);

    press('Backspace');
    press('Backspace', { repeat: true });
    press('ArrowUp');
    press('ArrowUp', { repeat: true });

    expect(remove).toHaveBeenCalledOnce();
    expect(pan).toHaveBeenCalledTimes(2);
  });

  it('leaves Ctrl, Cmd and Alt chords to the browser', () => {
    const run = vi.fn();
    bind([{ key: 'ArrowLeft', run }]);

    press('ArrowLeft', { ctrlKey: true });
    press('ArrowLeft', { metaKey: true });
    press('ArrowLeft', { altKey: true });

    expect(run).not.toHaveBeenCalled();
  });

  it('leaves keys to a field being typed into and to an open dialog', () => {
    const run = vi.fn();
    bind([{ key: 'Backspace', run }]);
    const input = document.createElement('input');
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    const dialogButton = document.createElement('button');
    dialog.append(dialogButton);
    document.body.append(input, dialog);

    press('Backspace', {}, input);
    press('Backspace', {}, dialogButton);

    expect(run).not.toHaveBeenCalled();
  });

  it('stops listening once detached', () => {
    const run = vi.fn();
    bind([{ key: 'Delete', run }]);

    detach();
    press('Delete');

    expect(run).not.toHaveBeenCalled();
  });
});
