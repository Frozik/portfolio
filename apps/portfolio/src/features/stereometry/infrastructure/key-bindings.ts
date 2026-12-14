import { isEditableEventTarget } from '../../../shared/lib/isEditableEventTarget';

/** A key the scene answers. Shift must match exactly; Ctrl, Cmd and Alt chords stay the browser's. */
export interface KeyBinding {
  readonly key: string;
  readonly shift?: boolean;
  /** Holding the key keeps firing it, as a camera move should; a command fires once per press. */
  readonly repeats?: boolean;
  readonly run: VoidFunction;
}

/** Widgets that move focus with the arrows themselves. */
const OWN_KEYBOARD_SELECTOR = '[role="dialog"], [role="menu"], [role="listbox"]';

function isHandledByControl(target: EventTarget | null): boolean {
  return (
    isEditableEventTarget(target) ||
    (target instanceof Element && target.closest(OWN_KEYBOARD_SELECTOR) !== null)
  );
}

/** Listens for the bindings on the whole window. Returns the unbind. */
export function attachKeyBindings(bindings: readonly KeyBinding[]): VoidFunction {
  function handleKeyDown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || isHandledByControl(event.target)) {
      return;
    }
    const binding = bindings.find(
      candidate => candidate.key === event.key && (candidate.shift ?? false) === event.shiftKey
    );
    if (binding === undefined) {
      return;
    }
    event.preventDefault();
    if (event.repeat && !(binding.repeats ?? false)) {
      return;
    }
    binding.run();
  }

  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}
