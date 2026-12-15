import { getIsHosted } from '@frozik/utils/isHosted';
import { groupBy } from 'lodash-es';
import { observer } from 'mobx-react-lite';

import { useSpaceShooterStore } from '../../application/useSpaceShooterStore';
import { CAMPAIGN } from '../../domain/campaign/campaign';
import { BossArenaRoute } from '../components/BossArenaRoute';
import { CreditsBadge } from '../components/CreditsBadge';
import { GameTitle } from '../components/GameTitle';
import { NeonButton } from '../components/NeonButton';
import { SectorRoute } from '../components/SectorRoute';
import { useKeyboardInput } from '../hooks/useKeyboardInput';
import { spaceShooterT } from '../translations';

const SECTORS = Object.values(groupBy(CAMPAIGN, level => level.sector));
/** The boss arena is a tool for reviewing the bosses, so only a local build shows it. */
const SHOWS_BOSS_ARENA = !getIsHosted();

/** The campaign as routes of levels, a panel per sector, with the hangar a step away. */
export const MapScreen = observer(() => {
  const store = useSpaceShooterStore();
  const keyboard = useKeyboardInput();
  return (
    <div className="absolute inset-0 overflow-y-auto bg-[radial-gradient(ellipse_at_top,rgb(56_240_255/0.08),transparent_60%)]">
      <div className="mx-auto flex max-w-2xl flex-col gap-8 px-5 py-10" data-testid="sector-map">
        <GameTitle kicker={spaceShooterT.subtitle} title={spaceShooterT.map} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <NeonButton onClick={store.openHangar}>{spaceShooterT.hangar}</NeonButton>
          <CreditsBadge credits={store.save.credits} />
        </div>
        {SECTORS.map(levels => (
          <SectorRoute key={levels[0].sector} levels={levels} />
        ))}
        {SHOWS_BOSS_ARENA && <BossArenaRoute />}
        <p className="text-center text-[11px] uppercase leading-relaxed tracking-[0.12em] text-white/40">
          {keyboard ? spaceShooterT.controls : spaceShooterT.touchControls}
        </p>
      </div>
    </div>
  );
});
