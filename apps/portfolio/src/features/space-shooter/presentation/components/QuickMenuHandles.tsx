import { ChevronRight, ChevronUp } from 'lucide-react';
import { observer } from 'mobx-react-lite';

import { useSpaceShooterStore } from '../../application/useSpaceShooterStore';
import { spaceShooterT } from '../translations';

/** The button is a generous invisible target around a small visible tab, easy to hit by thumb. */
const TARGET = 'absolute flex touch-none items-center justify-center';
const TAB =
  'flex items-center justify-center bg-cyan-300/15 text-cyan-200 shadow-[inset_0_0_0_1px_rgb(56_240_255/0.4)] backdrop-blur-sm';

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
        <span className={`${TAB} h-16 w-4 rounded-r-md`}>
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
          <span className={`${TAB} h-4 w-16 rounded-t-md`}>
            <ChevronUp className="size-3.5" strokeWidth={2.5} />
          </span>
        </button>
      )}
    </>
  );
});
