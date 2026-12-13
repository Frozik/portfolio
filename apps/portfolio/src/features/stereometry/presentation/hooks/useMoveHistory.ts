import { isNil } from 'lodash-es';
import { reaction } from 'mobx';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useEventCallback } from 'usehooks-ts';
import { z } from 'zod';

import type { StereometryStore } from '../../application/StereometryStore';
import { gameHistoryState, readGameHistoryEntry } from './game-history-entry';

const PICKER_PATH = '/stereometry';

/** react-router keeps the entry's position in the session history next to its own state. */
const routerHistoryStateSchema = z.object({ idx: z.number() });

/**
 * Only the first level mounted after a page load can be standing on entries
 * its own previous life wrote: that is a reload, not a return.
 */
let isFirstMountSincePageLoad = true;

function entryIndex(): number | undefined {
  return routerHistoryStateSchema.safeParse(window.history.state).data?.idx;
}

/**
 * Makes every move a browser-history entry of the level's own URL, so the
 * back gesture undoes and forward redoes. A level is one visit: stepping back
 * into a level that has been left skips straight past all of its entries, and
 * a reload restarts the level on its first entry.
 */
export function useMoveHistory(store: StereometryStore): {
  readonly undo: VoidFunction;
  readonly redo: VoidFunction;
  readonly leave: VoidFunction;
} {
  const navigate = useNavigate();
  const location = useLocation();
  const [session] = useState(() => crypto.randomUUID());
  const depthRef = useRef(0);
  const handledKeyRef = useRef<string | undefined>(undefined);
  const isRestartingRef = useRef(false);
  const isLeavingRef = useRef(false);

  const writeEntry = useEventCallback((depth: number, replace: boolean) => {
    depthRef.current = depth;
    void navigate(location.pathname, {
      replace,
      state: gameHistoryState({ session, depth }),
    });
  });

  useEffect(() => {
    if (handledKeyRef.current === location.key) {
      return;
    }
    handledKeyRef.current = location.key;
    const isFirstMount = isFirstMountSincePageLoad;
    isFirstMountSincePageLoad = false;

    const entry = readGameHistoryEntry(location.state);
    if (isNil(entry)) {
      writeEntry(0, true);
      return;
    }

    if (entry.session !== session) {
      if (entry.depth === 0 && (isFirstMount || isRestartingRef.current)) {
        isRestartingRef.current = false;
        writeEntry(0, true);
        return;
      }
      if (isFirstMount) {
        isRestartingRef.current = true;
        void navigate(-entry.depth);
        return;
      }
      const index = entryIndex();
      if (isNil(index) || index <= entry.depth) {
        void navigate(PICKER_PATH, { replace: true });
        return;
      }
      void navigate(-(entry.depth + 1));
      return;
    }

    const steps = entry.depth - depthRef.current;
    depthRef.current = entry.depth;
    for (let step = 0; step < Math.abs(steps); step++) {
      if (steps < 0) {
        store.undo();
      } else {
        store.redo();
      }
    }

    if (entry.depth === 0 && isLeavingRef.current) {
      void navigate(PICKER_PATH, { replace: true });
    }
  }, [location, navigate, session, store, writeEntry]);

  useEffect(
    () =>
      reaction(
        () => store.session?.history.moveCount,
        (count, previous) => {
          if (isNil(count) || isNil(previous) || count <= previous) {
            return;
          }
          writeEntry(depthRef.current + 1, false);
        }
      ),
    [store, writeEntry]
  );

  const undo = useEventCallback(() => {
    if (store.canUndo && depthRef.current > 0) {
      void navigate(-1);
    }
  });

  const redo = useEventCallback(() => {
    if (store.canRedo) {
      void navigate(1);
    }
  });

  const leave = useEventCallback(() => {
    if (depthRef.current === 0) {
      void navigate(PICKER_PATH, { replace: true });
      return;
    }
    isLeavingRef.current = true;
    void navigate(-depthRef.current);
  });

  return { undo, redo, leave };
}
