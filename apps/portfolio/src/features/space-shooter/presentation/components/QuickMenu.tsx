import { cn } from '@frozik/components/components/cn';
import { observer } from 'mobx-react-lite';
import type { ReactNode } from 'react';

import { useSpaceShooterStore } from '../../application/useSpaceShooterStore';
import type { SpecialKind } from '../../domain/hangar/loadout';
import { spaceShooterT } from '../translations';
import { SpecialIcon } from './SpecialIcon';
import { WEAPON_TINT, WeaponIcon } from './WeaponIcon';

const SPECIALS: readonly SpecialKind[] = ['ring', 'missiles', 'shield'];
const SPECIAL_TINT: Readonly<Record<SpecialKind, string>> = {
  shield: 'text-cyan-200',
  missiles: 'text-amber-200',
  ring: 'text-sky-200',
};
const PANEL =
  'flex gap-3 bg-[#03060c]/90 p-4 shadow-[inset_0_0_0_1px_rgb(56_240_255/0.45),0_0_24px_rgb(56_240_255/0.2)] transition-transform duration-200 ease-out';

/** A choice in a touch menu: a big icon, its name and a number in the corner. */
const Choice = ({
  label,
  badge,
  enabled,
  onChoose,
  testId,
  children,
}: {
  readonly label: string;
  readonly badge: number;
  readonly enabled: boolean;
  readonly onChoose: () => void;
  readonly testId: string;
  readonly children: ReactNode;
}) => (
  <button
    type="button"
    data-testid={testId}
    disabled={!enabled}
    onPointerDown={event => {
      event.stopPropagation();
      onChoose();
    }}
    className={cn(
      'relative flex w-20 touch-none flex-col items-center gap-1.5 bg-cyan-300/5 py-3 shadow-[inset_0_0_0_1px_rgb(56_240_255/0.3)] [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]',
      !enabled && 'opacity-35 grayscale'
    )}
  >
    {children}
    <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-white/80">
      {label}
    </span>
    <span className="absolute right-1 top-1 rounded bg-black/80 px-1 text-[10px] font-bold leading-4 text-white">
      {badge}
    </span>
  </button>
);

/**
 * The touch menus over a held sortie: specials slid in from the left, weapons up from the bottom.
 * Choosing acts and lets the sortie go on; a tap outside just closes the menu.
 */
export const QuickMenu = observer(() => {
  const store = useSpaceShooterStore();
  const { hud, quickMenu } = store;
  if (!hud || !quickMenu) {
    return null;
  }
  return (
    <div
      className="absolute inset-0 z-30 bg-black/45"
      data-testid="quick-menu"
      data-state={quickMenu}
      onPointerDown={store.closeQuickMenu}
    >
      {quickMenu === 'specials' ? (
        <div
          className={cn(
            PANEL,
            'absolute bottom-6 left-0 flex-col [clip-path:polygon(0_0,calc(100%-12px)_0,100%_12px,100%_100%,0_100%)] starting:-translate-x-full'
          )}
          onPointerDown={event => event.stopPropagation()}
        >
          {SPECIALS.map(special => (
            <Choice
              key={special}
              testId={`menu-special-${special}`}
              label={spaceShooterT.specials[special]}
              badge={hud.charges[special]}
              enabled={hud.charges[special] > 0}
              onChoose={() => store.chooseSpecial(special)}
            >
              <span className={SPECIAL_TINT[special]}>
                <SpecialIcon special={special} />
              </span>
            </Choice>
          ))}
        </div>
      ) : (
        <div
          className={cn(
            PANEL,
            'absolute inset-x-0 bottom-0 justify-center [clip-path:polygon(12px_0,calc(100%-12px)_0,100%_12px,100%_100%,0_100%,0_12px)] starting:translate-y-full'
          )}
          onPointerDown={event => event.stopPropagation()}
        >
          {hud.arsenal.map(({ kind, level }) => (
            <Choice
              key={kind}
              testId={`menu-weapon-${kind}`}
              label={spaceShooterT.weapons[kind]}
              badge={level}
              enabled={kind !== hud.weapon}
              onChoose={() => store.chooseWeapon(kind)}
            >
              <span className={WEAPON_TINT[kind]}>
                <WeaponIcon kind={kind} />
              </span>
            </Choice>
          ))}
        </div>
      )}
    </div>
  );
});
