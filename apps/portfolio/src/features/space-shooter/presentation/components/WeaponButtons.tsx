import { cn } from '@frozik/components/components/cn';
import { observer } from 'mobx-react-lite';

import { useSpaceShooterStore } from '../../application/useSpaceShooterStore';
import { useKeyboardInput } from '../hooks/useKeyboardInput';
import { spaceShooterT } from '../translations';
import { WEAPON_TINT, WeaponIcon } from './WeaponIcon';

/** The weapons the ship carries, bottom left beside the specials; shown only with more than one. With a keyboard each is labelled with the digit that picks it. */
export const WeaponButtons = observer(() => {
  const store = useSpaceShooterStore();
  const { hud } = store;
  const keyboard = useKeyboardInput();
  if (!hud || hud.arsenal.length < 2) {
    return null;
  }
  return (
    <div className="flex gap-2" data-testid="weapon-switch">
      {hud.arsenal.map(({ kind, level }, slot) => {
        const active = kind === hud.weapon;
        return (
          <button
            key={kind}
            type="button"
            data-testid={`weapon-${kind}`}
            data-state={active ? 'active' : 'ready'}
            aria-label={spaceShooterT.weapons[kind]}
            aria-pressed={active}
            onPointerDown={event => {
              event.stopPropagation();
              store.selectWeapon(kind);
            }}
            className={cn(
              'relative flex size-12 touch-none items-center justify-center rounded-xl border-2 bg-black/40 backdrop-blur-sm transition',
              WEAPON_TINT[kind],
              active
                ? 'scale-105 border-current bg-white/10 shadow-[0_0_12px_currentColor]'
                : 'border-white/20 opacity-60'
            )}
          >
            <WeaponIcon kind={kind} />
            {keyboard && (
              <span className="absolute -bottom-1 -left-1 rounded bg-black/85 px-1 font-mono text-[10px] font-bold leading-4 text-white/70">
                {slot + 1}
              </span>
            )}
            <span className="absolute -right-1 -top-1 rounded bg-black/80 px-1 text-[10px] font-bold leading-4 text-white">
              {level}
            </span>
          </button>
        );
      })}
    </div>
  );
});
