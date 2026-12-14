import { ChevronRight, ChevronUp } from 'lucide-react';
import { observer } from 'mobx-react-lite';

import { useSpaceShooterStore } from '../../application/useSpaceShooterStore';
import { spaceShooterT } from '../translations';

/** The button is a generous invisible target around a small visible tab, easy to hit by thumb. */
const TARGET = 'absolute flex touch-none items-center justify-center';
const TAB =
  'relative flex items-center justify-center bg-[#03060c]/30 text-cyan-200/85 shadow-[inset_0_0_0_1px_rgb(56_240_255/0.35)] transition-colors active:bg-cyan-300/25';
/** Flat against the screen edge, cut corners on the side facing the game, like the HUD's panels. */
const SIDE_TAB_SHAPE =
  '[clip-path:polygon(0_0,calc(100%-6px)_0,100%_6px,100%_calc(100%-6px),calc(100%-6px)_100%,0_100%)]';
const BOTTOM_TAB_SHAPE =
  '[clip-path:polygon(6px_0,calc(100%-6px)_0,100%_6px,100%_100%,0_100%,0_6px)]';
const GLOW_LINE = 'absolute bg-cyan-300/70 shadow-[0_0_6px_rgb(56_240_255/0.9)]';

/**
 * Small tabs on the edges that say a menu hides there: the specials at the bottom of the left
 * edge, the weapons in the middle of the bottom one (only with a choice). A tap opens it too —
 * some Android systems keep edge swipes for themselves.
 */
export const QuickMenuHandles = observer(() => {
  const store = useSpaceShooterStore();
  const { hud } = store;
  if (!hud) {
    return null;
  }
  return (
    <>
      <button
        type="button"
        aria-label={spaceShooterT.menus.specials}
        data-testid="specials-tab"
        onPointerDown={event => {
          event.stopPropagation();
          store.openQuickMenu('specials');
        }}
        className={`${TARGET} bottom-20 left-0 h-24 w-12 justify-start`}
      >
        <span className={`${TAB} ${SIDE_TAB_SHAPE} h-16 w-5`}>
          <span aria-hidden className={`${GLOW_LINE} inset-y-3 right-0.5 w-px`} />
          <ChevronRight className="size-3.5" strokeWidth={2.5} />
        </span>
      </button>
      {hud.arsenal.length > 1 && (
        <button
          type="button"
          aria-label={spaceShooterT.menus.weapons}
          data-testid="weapons-tab"
          onPointerDown={event => {
            event.stopPropagation();
            store.openQuickMenu('weapons');
          }}
          className={`${TARGET} bottom-0 left-1/2 h-12 w-28 -translate-x-1/2 items-end`}
        >
          <span className={`${TAB} ${BOTTOM_TAB_SHAPE} h-5 w-16`}>
            <span aria-hidden className={`${GLOW_LINE} inset-x-3 top-0.5 h-px`} />
            <ChevronUp className="size-3.5" strokeWidth={2.5} />
          </span>
        </button>
      )}
    </>
  );
});
