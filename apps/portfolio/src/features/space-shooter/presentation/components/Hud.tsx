import { observer } from 'mobx-react-lite';

import type { ArmourBar as ArmourBarShares } from '../../application/hud';
import { useSpaceShooterStore } from '../../application/useSpaceShooterStore';
import { spaceShooterT } from '../translations';
import { LivesRow } from './LivesRow';

const BarLabel = ({ label, title }: { readonly label: string; readonly title?: string }) => (
  <span
    className="w-16 text-[10px] font-semibold uppercase tracking-wider text-white/70"
    title={title}
  >
    {label}
  </span>
);

/** Hull and barrier in one track: green hull from the left, the cyan barrier right after it. */
const ArmourBar = ({ armour }: { readonly armour: ArmourBarShares }) => (
  <div className="flex items-center gap-2" data-testid="armour-bar">
    <BarLabel
      label={spaceShooterT.hud.armour}
      title={`${spaceShooterT.hud.hull} / ${spaceShooterT.hud.barrier}`}
    />
    <div className="flex h-1.5 w-24 overflow-hidden rounded-full bg-white/10 sm:w-32">
      <div
        className="h-full bg-emerald-400 transition-[width] duration-150"
        style={{ width: `${armour.hull * 100}%` }}
      />
      <div
        className="h-full bg-cyan-300 transition-[width] duration-150"
        style={{ width: `${armour.barrier * 100}%` }}
      />
    </div>
  </div>
);

/** The time left on power boosts, as wide as the defence bar, emptying as it runs out. */
const BoostBar = ({ share }: { readonly share: number }) => (
  <div className="flex items-center gap-2" data-testid="boost-bar">
    <BarLabel label={spaceShooterT.hud.boost} />
    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10 sm:w-32">
      <div
        className="h-full rounded-full bg-amber-300 transition-[width] duration-100 ease-linear"
        style={{ width: `${share * 100}%` }}
      />
    </div>
  </div>
);

export const Hud = observer(() => {
  const store = useSpaceShooterStore();
  const { hud } = store;
  if (!hud) {
    return null;
  }
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 p-3">
      <div
        className="absolute inset-x-0 top-0 h-px bg-white/5"
        data-testid="level-progress"
        aria-hidden
      >
        <div
          className="h-full bg-cyan-300/40"
          style={{ width: `${Math.round(hud.progress * 100)}%` }}
        />
      </div>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <ArmourBar armour={hud.armour} />
          {hud.boost !== undefined && <BoostBar share={hud.boost} />}
        </div>
        <div className="flex flex-col items-end gap-1 text-xs">
          <span className="font-semibold text-amber-200" data-testid="sortie-credits">
            {hud.credits} ₵
          </span>
          <LivesRow left={hud.lives} total={hud.livesTotal} label={spaceShooterT.hud.lives} />
        </div>
      </div>
      {hud.boss !== undefined && (
        <div className="mx-auto w-2/3" data-testid="boss-bar">
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-rose-500"
              style={{ width: `${Math.round(hud.boss * 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
});
