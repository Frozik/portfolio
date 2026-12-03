import { isNil } from 'lodash-es';
import type { PointerEvent } from 'react';
import { useRef } from 'react';
import { useEventCallback } from 'usehooks-ts';

import { SCRUB_THRESHOLD_PX, scrubStep } from '../unit-scrub';

interface IScrubGesture {
  readonly startY: number;
  readonly lastY: number;
  readonly lastTime: number;
  readonly dragging: boolean;
  readonly remainder: number;
}

const PRIMARY_BUTTON = 0;

/**
 * Press on a value and drag up or down to step it, faster the faster the pointer moves.
 * A press that barely moves is a tap: it hands the value over for typing.
 */
export function useUnitScrub(
  dialSize: number,
  onSteps: (steps: number) => void,
  onTap: (target: HTMLElement) => void
): {
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerCancel: () => void;
} {
  const gestureRef = useRef<IScrubGesture | undefined>(undefined);

  const handlePointerDown = useEventCallback((event: PointerEvent<HTMLElement>) => {
    if (event.button !== PRIMARY_BUTTON) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    gestureRef.current = {
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      dragging: false,
      remainder: 0,
    };
  });

  const handlePointerMove = useEventCallback((event: PointerEvent<HTMLElement>) => {
    const gesture = gestureRef.current;
    if (isNil(gesture)) {
      return;
    }
    if (!gesture.dragging && Math.abs(event.clientY - gesture.startY) < SCRUB_THRESHOLD_PX) {
      return;
    }
    const { steps, remainder } = scrubStep(
      gesture.remainder,
      event.clientY - gesture.lastY,
      event.timeStamp - gesture.lastTime,
      dialSize
    );
    gestureRef.current = {
      ...gesture,
      dragging: true,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      remainder,
    };
    if (steps !== 0) {
      onSteps(steps);
    }
  });

  const handlePointerUp = useEventCallback((event: PointerEvent<HTMLElement>) => {
    const gesture = gestureRef.current;
    gestureRef.current = undefined;
    if (!isNil(gesture) && !gesture.dragging) {
      onTap(event.currentTarget);
    }
  });

  const handlePointerCancel = useEventCallback(() => {
    gestureRef.current = undefined;
  });

  return {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerCancel,
  };
}
