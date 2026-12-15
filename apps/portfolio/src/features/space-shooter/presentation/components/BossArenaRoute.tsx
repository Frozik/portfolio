import { cn } from '@frozik/components/components/cn';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useEventCallback } from 'usehooks-ts';

import { BOSS_ARENA } from '../../domain/campaign/campaign';
import { spaceShooterT } from '../translations';
import { HudPanel } from './HudPanel';
import { LevelStop } from './LevelStop';

/** Every boss of the campaign to rehearse straight away; folded until a click opens it. */
export const BossArenaRoute = () => {
  const [open, setOpen] = useState(false);
  const handleToggle = useEventCallback(() => setOpen(!open));
  return (
    <HudPanel caption={spaceShooterT.bossArena}>
      <button
        type="button"
        aria-expanded={open}
        data-testid="boss-arena"
        onClick={handleToggle}
        className="flex items-center justify-between gap-3 text-left text-[11px] uppercase tracking-[0.25em] text-white/60 outline-none hover:text-white focus-visible:text-white"
      >
        <span>{spaceShooterT.bossArenaNote}</span>
        <ChevronDown className={cn('size-4 shrink-0 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <ol>
          {BOSS_ARENA.map((level, index) => (
            <LevelStop
              key={level.id}
              level={level}
              mark={level.sector}
              last={index === BOSS_ARENA.length - 1}
            />
          ))}
        </ol>
      )}
    </HudPanel>
  );
};
