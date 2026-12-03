import { useEffect, useRef } from 'react';
import { useEventCallback } from 'usehooks-ts';

const HOLD_INITIAL_DELAY_MS = 400;
const HOLD_REPEAT_INTERVAL_MS = 80;

/** Click steps once; holding the pointer repeats after a short delay. */
export function useHoldRepeat(onStep: () => void): {
  readonly onClick: () => void;
  readonly onPointerDown: () => void;
  readonly onPointerUp: () => void;
  readonly onPointerLeave: () => void;
  readonly onPointerCancel: () => void;
} {
  const delayRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const repeatedRef = useRef(false);
  const step = useEventCallback(onStep);

  const stop = useEventCallback(() => {
    clearTimeout(delayRef.current);
    clearInterval(intervalRef.current);
    delayRef.current = undefined;
    intervalRef.current = undefined;
  });

  const start = useEventCallback(() => {
    stop();
    repeatedRef.current = false;
    delayRef.current = setTimeout(() => {
      intervalRef.current = setInterval(() => {
        repeatedRef.current = true;
        step();
      }, HOLD_REPEAT_INTERVAL_MS);
    }, HOLD_INITIAL_DELAY_MS);
  });

  // A click that ends a hold has already stepped through the repeat.
  const handleClick = useEventCallback(() => {
    if (repeatedRef.current) {
      repeatedRef.current = false;
      return;
    }
    step();
  });

  useEffect(() => stop, [stop]);

  return {
    onClick: handleClick,
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
  };
}
