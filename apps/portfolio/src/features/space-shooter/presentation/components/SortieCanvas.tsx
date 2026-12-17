import { isNil } from 'lodash-es';
import { useEffect, useRef, useState } from 'react';

import type { Sortie } from '../../application/sortie';
import type { SortieAdapters } from '../../application/sortie-view';
import type { SpaceShooterStore } from '../../application/SpaceShooterStore';
import { spaceShooterT } from '../translations';

const MAX_FRAME_SECONDS = 0.1;

/** Runs the frame loop of one sortie: controls in, fixed ticks, a drawn frame out. */
export const SortieCanvas = ({
  store,
  sortie,
  adapters,
}: {
  readonly store: SpaceShooterStore;
  readonly sortie: Sortie;
  readonly adapters: SortieAdapters;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (isNil(canvas)) {
      return undefined;
    }
    const view = adapters.createView(canvas, () => setUnsupported(true));
    const controls = adapters.createControls(canvas);
    let frameId = 0;
    let previous: number | undefined;
    const frame = (now: number): void => {
      const time = now / 1000;
      const dt = isNil(previous) ? 0 : Math.min(time - previous, MAX_FRAME_SECONDS);
      previous = time;
      const snapshot = controls.take();
      if (snapshot.togglePause) {
        store.togglePause();
      }
      if (snapshot.openMenu) {
        store.openQuickMenu(snapshot.openMenu);
      }
      const aim = isNil(snapshot.touch)
        ? undefined
        : view.windowPointAt(snapshot.touch.x, snapshot.touch.y);
      const sight = view.sight();
      if (!isNil(sight)) {
        sortie.showSight(sight);
      }
      sortie.advance(time, snapshot, aim);
      view.draw(sortie.world, sortie.drainEvents(), store.paused ? 0 : dt, time);
      frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);
    const handleVisibility = (): void => {
      if (document.hidden) {
        store.pause();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener('visibilitychange', handleVisibility);
      controls.dispose();
      view.dispose();
    };
  }, [store, sortie, adapters]);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none"
        data-testid="sortie-canvas"
      />
      {unsupported && (
        <div
          className="absolute inset-0 flex items-center justify-center p-8 text-center text-sm text-white/80"
          data-testid="no-webgpu"
        >
          {spaceShooterT.noWebGpu}
        </div>
      )}
    </>
  );
};
