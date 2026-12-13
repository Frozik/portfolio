import { Pause } from 'lucide-react';
import { observer } from 'mobx-react-lite';

import type { SortieAdapters } from '../../application/sortie-view';
import { useSpaceShooterStore } from '../../application/useSpaceShooterStore';
import { GameTitle } from '../components/GameTitle';
import { Hud } from '../components/Hud';
import { HudPanel } from '../components/HudPanel';
import { NeonButton } from '../components/NeonButton';
import { QuickMenu } from '../components/QuickMenu';
import { QuickMenuHandles } from '../components/QuickMenuHandles';
import { SortieCanvas } from '../components/SortieCanvas';
import { SpecialButtons } from '../components/SpecialButtons';
import { WeaponButtons } from '../components/WeaponButtons';
import { useKeyboardInput } from '../hooks/useKeyboardInput';
import { levelTitle } from '../level-title';
import { spaceShooterT } from '../translations';

export const SortieScreen = observer(({ adapters }: { readonly adapters: SortieAdapters }) => {
  const store = useSpaceShooterStore();
  const { sortie, paused, hint, warning } = store;
  const keyboard = useKeyboardInput();

  if (!sortie) {
    return null;
  }
  return (
    <div className="absolute inset-0 flex justify-center">
      <div className="relative aspect-[9/16] h-full max-w-full">
        <SortieCanvas store={store} sortie={sortie} adapters={adapters} />
        <Hud />
        {keyboard ? (
          <div className="absolute bottom-6 left-4 flex flex-col items-start gap-4">
            <SpecialButtons />
            <WeaponButtons />
          </div>
        ) : (
          <>
            <QuickMenuHandles />
            <QuickMenu />
          </>
        )}
        <button
          type="button"
          aria-label={spaceShooterT.hud.pause}
          data-testid="pause"
          onClick={store.togglePause}
          className="absolute right-3 bottom-4 flex size-10 items-center justify-center bg-black/40 text-cyan-100 shadow-[inset_0_0_0_1px_rgb(56_240_255/0.45)] backdrop-blur-sm transition hover:bg-cyan-300/15 [clip-path:polygon(6px_0,100%_0,100%_calc(100%-6px),calc(100%-6px)_100%,0_100%,0_6px)]"
        >
          <Pause className="size-4" strokeWidth={2.5} />
        </button>
        {hint && (
          <div
            key={hint}
            className="pointer-events-none absolute inset-x-0 top-28 mx-auto flex w-fit max-w-[82%] flex-col items-center gap-1 bg-[#03060c]/80 px-5 py-3 text-center shadow-[inset_0_0_0_1px_rgb(56_240_255/0.45),0_0_18px_rgb(56_240_255/0.18)] backdrop-blur-sm transition-[opacity,translate] duration-500 [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)] starting:-translate-y-2 starting:opacity-0"
            data-testid="hint"
          >
            <span className="text-[9px] font-bold uppercase tracking-[0.4em] text-cyan-300/80">
              {spaceShooterT.hintCaption}
            </span>
            <span className="text-[11px] font-semibold uppercase leading-relaxed tracking-[0.14em] text-cyan-50">
              {keyboard ? spaceShooterT.hints[hint] : spaceShooterT.touchHints[hint]}
            </span>
          </div>
        )}
        {warning && (
          <div
            className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-2xl font-bold tracking-[0.4em] text-rose-400 [text-shadow:0_0_16px_rgb(255_59_107/0.8)]"
            data-testid="warning"
          >
            {spaceShooterT.warning}
          </div>
        )}
        {paused && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center bg-[#03060c]/75 p-6 backdrop-blur-[2px]"
            data-testid="pause-overlay"
          >
            <HudPanel
              caption={levelTitle(sortie.world.level)}
              className="w-full max-w-xs items-center gap-6"
            >
              <GameTitle title={spaceShooterT.paused} />
              <div className="flex w-full flex-col gap-3">
                <NeonButton tone="primary" onClick={store.togglePause}>
                  {spaceShooterT.resume}
                </NeonButton>
                <NeonButton onClick={store.openMap}>{spaceShooterT.abandon}</NeonButton>
              </div>
            </HudPanel>
          </div>
        )}
      </div>
    </div>
  );
});
