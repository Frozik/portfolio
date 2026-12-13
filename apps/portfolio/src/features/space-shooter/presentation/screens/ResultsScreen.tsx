import { cn } from '@frozik/components/components/cn';
import { observer } from 'mobx-react-lite';
import { useEventCallback } from 'usehooks-ts';

import type { Screen } from '../../application/SpaceShooterStore';
import { useSpaceShooterStore } from '../../application/useSpaceShooterStore';
import { getLevel, isLevelOpen } from '../../domain/campaign/campaign';
import { MEDALS } from '../../domain/hangar/save-data';
import { GameTitle } from '../components/GameTitle';
import { HudPanel } from '../components/HudPanel';
import { MedalBadge } from '../components/MedalBadge';
import { NeonButton } from '../components/NeonButton';
import { StatBar } from '../components/StatBar';
import { levelTitle } from '../level-title';
import { spaceShooterT } from '../translations';

const Credits = ({ amount, large }: { readonly amount: number; readonly large?: boolean }) => (
  <span
    className={cn(
      'font-mono font-semibold tabular-nums text-amber-200 [text-shadow:0_0_10px_rgb(255_210_74/0.6)]',
      large ? 'text-2xl' : 'text-sm'
    )}
  >
    +{amount.toLocaleString()} ₵
  </span>
);

/** The debrief after a sortie: what was done, what it paid, the medals, and where to fly next. */
export const ResultsScreen = observer(
  ({ screen }: { readonly screen: Extract<Screen, { readonly kind: 'results' }> }) => {
    const store = useSpaceShooterStore();
    const { outcome, reward, levelId } = screen;
    const level = getLevel(levelId);
    const next = level.next.find(id => isLevelOpen(store.save, getLevel(id)));
    const handleRetry = useEventCallback(() => store.startLevel(levelId));
    const handleNext = useEventCallback(() => {
      if (next) {
        store.startLevel(next);
      }
    });
    const lines = [
      [spaceShooterT.results.collected, reward.collected],
      [spaceShooterT.results.clearBonus, reward.clearBonus],
      [spaceShooterT.results.medalBonus, reward.medalBonus],
    ] as const;
    const total = reward.collected + reward.clearBonus + reward.medalBonus;
    return (
      <div className="absolute inset-0 overflow-y-auto bg-[radial-gradient(ellipse_at_top,rgb(56_240_255/0.08),transparent_60%)]">
        <div
          className="mx-auto flex max-w-xl flex-col gap-8 px-5 py-10"
          data-testid="results"
          data-state={outcome.cleared ? 'cleared' : 'failed'}
        >
          <GameTitle
            kicker={levelTitle(level)}
            title={outcome.cleared ? spaceShooterT.results.cleared : spaceShooterT.results.failed}
            tone={outcome.cleared ? 'cyan' : 'rose'}
          />

          <HudPanel caption={spaceShooterT.results.mission}>
            <StatBar
              label={spaceShooterT.results.kills}
              value={outcome.enemiesKilled}
              total={outcome.enemiesTotal}
              tone="cyan"
            />
            <StatBar
              label={spaceShooterT.results.rescued}
              value={outcome.podsRescued}
              total={outcome.podsTotal}
              tone="emerald"
            />
          </HudPanel>

          {outcome.cheated && (
            <p
              className="rounded-lg border border-amber-300/40 bg-amber-300/10 px-4 py-3 text-center text-sm text-amber-200"
              data-testid="cheated"
            >
              {spaceShooterT.results.cheated}
            </p>
          )}

          <HudPanel caption={spaceShooterT.results.reward}>
            <ul className="flex flex-col gap-2">
              {lines.map(([label, value]) => (
                <li key={label} className="flex items-baseline gap-2 text-sm">
                  <span className="text-white/70">{label}</span>
                  <span className="flex-1 border-b border-dotted border-white/15" />
                  <Credits amount={value} />
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-cyan-300/20 pt-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-white/60">
                {spaceShooterT.results.total}
              </span>
              <Credits amount={total} large />
            </div>
            <div
              className="text-right text-xs uppercase tracking-[0.2em] text-white/45"
              data-testid="credits"
            >
              {spaceShooterT.credits}: {store.save.credits.toLocaleString()} ₵
            </div>
          </HudPanel>

          <HudPanel caption={spaceShooterT.results.medals}>
            <ul className="grid grid-cols-3 gap-3 pt-1">
              {MEDALS.map(medal => (
                <MedalBadge
                  key={medal}
                  medal={medal}
                  earned={reward.medals.includes(medal)}
                  fresh={reward.newMedals.includes(medal)}
                />
              ))}
            </ul>
          </HudPanel>

          <nav className="flex flex-wrap justify-center gap-3">
            {outcome.cleared && next && (
              <NeonButton tone="primary" onClick={handleNext}>
                {spaceShooterT.results.next}
              </NeonButton>
            )}
            <NeonButton onClick={handleRetry}>{spaceShooterT.results.retry}</NeonButton>
            <NeonButton onClick={store.openHangar}>{spaceShooterT.hangar}</NeonButton>
            <NeonButton onClick={store.openMap}>{spaceShooterT.map}</NeonButton>
          </nav>
        </div>
      </div>
    );
  }
);
