import { cn } from '@frozik/components/components/cn';
import { ChevronDown, Lock } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { useEventCallback } from 'usehooks-ts';

import { useSpaceShooterStore } from '../../application/useSpaceShooterStore';
import { isLevelOpen } from '../../domain/campaign/campaign';
import { sectorMedals } from '../../domain/campaign/sector-medals';
import type { LevelDefinition } from '../../domain/level/level-definition';
import { sectorTitle } from '../level-title';
import { spaceShooterT } from '../translations';
import { HudPanel } from './HudPanel';
import { LevelStop } from './LevelStop';
import { MedalRow } from './MedalRow';

/**
 * One sector's route of levels. The sector being played opens by itself; a finished or a locked
 * one stays folded to a line, and a click opens it.
 */
export const SectorRoute = observer(
  ({ levels }: { readonly levels: readonly LevelDefinition[] }) => {
    const store = useSpaceShooterStore();
    const { sector } = levels[0];
    const reached = levels.some(level => isLevelOpen(store.save, level));
    const cleared = levels.filter(level => store.save.records[level.id]?.cleared === true).length;
    const [open, setOpen] = useState(reached && cleared < levels.length);
    const handleToggle = useEventCallback(() => setOpen(!open));
    return (
      <HudPanel caption={sectorTitle(sector)}>
        <button
          type="button"
          aria-expanded={open}
          data-testid={`sector-${sector}`}
          data-state={reached ? 'reached' : 'locked'}
          onClick={handleToggle}
          className="flex items-center justify-between gap-3 text-left text-[11px] uppercase tracking-[0.25em] text-white/60 outline-none hover:text-white focus-visible:text-white"
        >
          <span className="flex items-center gap-2">
            {!reached && <Lock className="size-3.5" />}
            {cleared} / {levels.length} · {spaceShooterT.cleared}
          </span>
          <span className="ml-auto" data-testid="sector-medals">
            <MedalRow earned={sectorMedals(store.save.records, levels)} />
          </span>
          <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} />
        </button>
        {open && (
          <ol>
            {levels.map((level, index) => (
              <LevelStop
                key={level.id}
                level={level}
                mark={level.slot}
                last={index === levels.length - 1}
              />
            ))}
          </ol>
        )}
      </HudPanel>
    );
  }
);
