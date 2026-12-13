import { cn } from '@frozik/components/components/cn';
import { isNil } from 'lodash-es';
import { Lock } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { useEventCallback } from 'usehooks-ts';

import { useSpaceShooterStore } from '../../application/useSpaceShooterStore';
import { BOSSES } from '../../domain/bosses/bosses';
import { isLevelOpen } from '../../domain/campaign/campaign';
import type { LevelDefinition } from '../../domain/level/level-definition';
import { levelTitle } from '../level-title';
import { spaceShooterT } from '../translations';
import { MedalRow } from './MedalRow';
import { NeonButton } from './NeonButton';

type NodeState = 'locked' | 'open' | 'cleared';

const NODE_STYLE: Readonly<Record<NodeState, string>> = {
  locked: 'bg-white/5 text-white/30 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.15)]',
  open: 'bg-cyan-300 text-cyan-950 shadow-[0_0_14px_rgb(56_240_255/0.8)]',
  cleared: 'bg-cyan-950 text-cyan-200 shadow-[inset_0_0_0_1.5px_rgb(56_240_255/0.8)]',
};

function bossTag(level: LevelDefinition): string | undefined {
  if (isNil(level.boss)) {
    return undefined;
  }
  return BOSSES[level.boss.boss].tier === 'boss' ? spaceShooterT.hud.boss : spaceShooterT.miniBoss;
}

/** One stop on the sector route: its node on the line, its name, medals and the launch button. */
export const LevelStop = observer(
  ({
    level,
    mark,
    last,
  }: {
    readonly level: LevelDefinition;
    readonly mark: number | string;
    readonly last: boolean;
  }) => {
    const store = useSpaceShooterStore();
    const unlocked = isLevelOpen(store.save, level);
    const record = store.save.records[level.id];
    const state: NodeState = !unlocked ? 'locked' : record?.cleared ? 'cleared' : 'open';
    const tag = bossTag(level);
    const handleLaunch = useEventCallback(() => store.startLevel(level.id));
    return (
      <li
        className="relative flex gap-4 pb-6 last:pb-0"
        data-testid={`level-${level.id}`}
        data-state={state}
      >
        {!last && (
          <span
            aria-hidden
            className={cn(
              'absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5',
              unlocked ? 'bg-cyan-300/40' : 'bg-white/10'
            )}
          />
        )}
        <span
          className={cn(
            'relative z-10 flex size-8 shrink-0 rotate-45 items-center justify-center',
            NODE_STYLE[state]
          )}
        >
          <span className="-rotate-45 font-mono text-xs font-bold">
            {state === 'locked' ? <Lock className="size-3.5" /> : mark}
          </span>
        </span>
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <span
              className={cn(
                'text-xs font-semibold uppercase tracking-[0.18em]',
                unlocked ? 'text-white' : 'text-white/40'
              )}
            >
              {levelTitle(level)}
            </span>
            <div className="flex items-center gap-3">
              <MedalRow earned={record?.medals ?? []} />
              {!isNil(tag) && (
                <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-rose-300 [text-shadow:0_0_8px_rgb(255_59_107/0.6)]">
                  {tag}
                </span>
              )}
              {state === 'cleared' && (
                <span
                  className={cn(
                    'text-[10px] uppercase tracking-[0.25em]',
                    record?.cheated ? 'text-amber-300/80' : 'text-cyan-300/80'
                  )}
                  data-state={record?.cheated ? 'cheated' : 'honest'}
                >
                  {record?.cheated ? spaceShooterT.clearedWithCheats : spaceShooterT.cleared}
                </span>
              )}
            </div>
          </div>
          <NeonButton
            size="sm"
            tone={state === 'open' ? 'primary' : 'secondary'}
            disabled={!unlocked}
            onClick={handleLaunch}
          >
            {unlocked ? spaceShooterT.launch : spaceShooterT.locked}
          </NeonButton>
        </div>
      </li>
    );
  }
);
