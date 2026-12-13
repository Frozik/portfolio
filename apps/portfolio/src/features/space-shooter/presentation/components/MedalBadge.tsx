import { cn } from '@frozik/components/components/cn';

import type { MedalId } from '../../domain/hangar/save-data';
import { spaceShooterT } from '../translations';
import { MedalChevron } from './MedalChevron';

/** A medal on the debrief: its chevron patch, its name, and a tag when it is new. */
export const MedalBadge = ({
  medal,
  earned,
  fresh,
}: {
  readonly medal: MedalId;
  readonly earned: boolean;
  readonly fresh: boolean;
}) => {
  return (
    <li
      className="flex flex-col items-center gap-2 text-center"
      data-state={earned ? 'earned' : 'missing'}
    >
      <div className="relative">
        <MedalChevron medal={medal} earned={earned} size="lg" />
        {fresh && (
          <span className="absolute -right-3 -top-2 rounded-sm bg-cyan-300 px-1 text-[9px] font-bold uppercase tracking-wider text-cyan-950 shadow-[0_0_8px_rgb(56_240_255/0.8)]">
            {spaceShooterT.results.newMedal}
          </span>
        )}
      </div>
      <span
        className={cn(
          'text-[11px] font-medium uppercase leading-tight tracking-wider',
          earned ? 'text-amber-100' : 'text-white/35'
        )}
      >
        {spaceShooterT.medals[medal]}
      </span>
    </li>
  );
};
