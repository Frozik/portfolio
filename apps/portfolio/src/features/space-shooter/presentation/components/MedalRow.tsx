import { MEDALS, type MedalId } from '../../domain/hangar/save-data';
import { spaceShooterT } from '../translations';
import { MedalChevron } from './MedalChevron';

/** A level's medals as a row of small chevron patches, lit for the ones won. */
export const MedalRow = ({ earned }: { readonly earned: readonly MedalId[] }) => (
  <span className="flex gap-1.5">
    {MEDALS.map(medal => (
      <span
        key={medal}
        title={spaceShooterT.medals[medal]}
        data-state={earned.includes(medal) ? 'earned' : 'missing'}
      >
        <MedalChevron medal={medal} earned={earned.includes(medal)} size="sm" />
      </span>
    ))}
  </span>
);
