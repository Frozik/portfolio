import { cn } from '@frozik/components/components/cn';
import { observer } from 'mobx-react-lite';

import { useSpaceShooterStore } from '../../application/useSpaceShooterStore';
import type { SpecialKind } from '../../domain/hangar/loadout';
import { useKeyboardInput } from '../hooks/useKeyboardInput';
import { spaceShooterT } from '../translations';
import { SpecialIcon } from './SpecialIcon';

const ORDER: readonly SpecialKind[] = ['ring', 'missiles', 'shield'];
const LIT: Readonly<Record<SpecialKind, string>> = {
  shield: 'border-cyan-300 text-cyan-200 shadow-[0_0_14px_rgb(56_240_255/0.5)]',
  missiles: 'border-amber-300 text-amber-200 shadow-[0_0_14px_rgb(255_176_102/0.5)]',
  ring: 'border-sky-300 text-sky-200 shadow-[0_0_14px_rgb(168_251_255/0.5)]',
};
const SPENT = 'border-white/15 text-white/25 grayscale';
/** The keys that fire each special, shown on its button when there is a keyboard. */
const KEY_LABEL: Readonly<Record<SpecialKind, string>> = { shield: 'F', missiles: 'E', ring: 'Q' };

/** The specials as a column of big icons, the shield lowest within reach of the thumb; grey when spent. */
export const SpecialButtons = observer(() => {
  const store = useSpaceShooterStore();
  const { hud } = store;
  const keyboard = useKeyboardInput();
  if (!hud) {
    return null;
  }
  return (
    <div className="flex flex-col gap-3">
      {ORDER.map(special => {
        const charges = hud.charges[special];
        const active = hud.active[special];
        return (
          <button
            key={special}
            type="button"
            data-testid={`special-${special}`}
            data-state={active ? 'active' : charges > 0 ? 'ready' : 'empty'}
            aria-label={spaceShooterT.specials[special]}
            onPointerDown={event => {
              event.stopPropagation();
              store.triggerSpecial(special);
            }}
            className={cn(
              'relative flex size-16 touch-none items-center justify-center rounded-full border-2 bg-black/40 backdrop-blur-sm transition',
              charges === 0 && !active ? SPENT : LIT[special],
              active && 'scale-95 bg-white/15'
            )}
          >
            <SpecialIcon special={special} />
            {keyboard && (
              <span className="absolute -bottom-1 -left-1 rounded bg-black/85 px-1 font-mono text-[10px] font-bold leading-4 text-white/70">
                {KEY_LABEL[special]}
              </span>
            )}
            <span
              className={cn(
                'absolute -right-1 -top-1 min-w-5 rounded px-1 text-center text-[11px] font-bold leading-5',
                charges > 0 ? 'bg-black/85 text-white' : 'bg-black/70 text-white/40'
              )}
            >
              {charges}
            </span>
          </button>
        );
      })}
    </div>
  );
});
