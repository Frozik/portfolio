import { isNil } from 'lodash-es';
import { createAtom, makeAutoObservable, observableRef, runInAction } from 'mobx';

import { getLevel } from '../domain/campaign/campaign';
import { keepChargesLeft } from '../domain/hangar/charge-stock';
import { deriveLoadout } from '../domain/hangar/derive-loadout';
import type { FrontWeaponKind } from '../domain/hangar/front-weapons';
import type { SpecialKind } from '../domain/hangar/loadout';
import { applyRun, type RunOutcome, type RunReward, rewardOf } from '../domain/hangar/run-result';
import type { SaveData } from '../domain/hangar/save-data';
import { buy, canBuy, equip, priceOf, type Purchase } from '../domain/hangar/shop';
import type { HintId, LevelId } from '../domain/level/level-definition';
import type { QuickMenu } from '../domain/ports/control-source';
import type { ISaveStorage } from '../domain/ports/save-storage';
import { boughtChargesLeft } from '../domain/sim/charges';
import type { SimEvent, World } from '../domain/sim/world';
import { createSaveStorage } from '../infrastructure/save-storage';
import { type HudSnapshot, hudOf } from './hud';
import { Sortie } from './sortie';

export type Screen =
  | { readonly kind: 'map' }
  | { readonly kind: 'hangar' }
  | { readonly kind: 'sortie'; readonly levelId: LevelId }
  | {
      readonly kind: 'results';
      readonly levelId: LevelId;
      readonly outcome: RunOutcome;
      readonly reward: RunReward;
    };

const HUD_TICKS = 6;
const HINT_SECONDS = 4;
const WARNING_SECONDS = 3;
/** After a loss the wreck stays on screen a while; after a clear the ship has already flown away. */
const RESULTS_DELAY_MS = { cleared: 500, failed: 1800 } as const;
const MS_PER_SECOND = 1000;

function outcomeOf(world: World): RunOutcome {
  const { stats } = world;
  return {
    cleared: world.status === 'cleared',
    credits: stats.credits,
    enemiesTotal: stats.enemiesTotal,
    enemiesKilled: stats.enemiesKilled,
    hullDamaged: stats.hullDamaged,
    podsTotal: stats.podsTotal,
    podsRescued: stats.podsRescued,
    cheated: stats.cheated,
  };
}

export class SpaceShooterStore {
  save: SaveData;
  screen: Screen = { kind: 'map' };
  sortie: Sortie | undefined = undefined;
  hint: HintId | undefined = undefined;
  warning = false;
  paused = false;
  /** A touch menu open over the sortie; the sortie holds still while it is. */
  quickMenu: QuickMenu | undefined = undefined;

  /**
   * The world runs sixty times a second outside MobX; the HUD reads it through this atom,
   * which is reported changed every few ticks rather than every one.
   */
  private readonly worldAtom = createAtom('SpaceShooterWorld');
  private ticksSinceHud = 0;
  private readonly timers = new Set<number>();

  constructor(private readonly storage: ISaveStorage = createSaveStorage()) {
    this.save = storage.read();
    makeAutoObservable<this, 'worldAtom' | 'ticksSinceHud' | 'timers' | 'storage'>(
      this,
      {
        sortie: observableRef,
        worldAtom: false,
        ticksSinceHud: false,
        timers: false,
        storage: false,
      },
      { autoBind: true }
    );
  }

  get hud(): HudSnapshot | undefined {
    this.worldAtom.reportObserved();
    return isNil(this.sortie) ? undefined : hudOf(this.sortie.world);
  }

  priceOf(purchase: Purchase): number | undefined {
    return priceOf(this.save, purchase);
  }

  canBuy(purchase: Purchase): boolean {
    return canBuy(this.save, purchase);
  }

  buy(purchase: Purchase): void {
    this.persist(buy(this.save, purchase));
  }

  equip(weapon: FrontWeaponKind): void {
    this.persist(equip(this.save, weapon));
  }

  openMap(): void {
    this.endSortie();
    this.screen = { kind: 'map' };
  }

  openHangar(): void {
    this.endSortie();
    this.screen = { kind: 'hangar' };
  }

  startLevel(levelId: LevelId): void {
    this.endSortie();
    this.sortie = new Sortie(
      getLevel(levelId),
      deriveLoadout(this.save),
      this.handleTick,
      () => this.paused || !isNil(this.quickMenu)
    );
    this.paused = false;
    this.quickMenu = undefined;
    this.hint = undefined;
    this.warning = false;
    this.screen = { kind: 'sortie', levelId };
  }

  togglePause(): void {
    if (isNil(this.sortie) || this.sortie.world.status !== 'playing') {
      return;
    }
    this.quickMenu = undefined;
    this.paused = !this.paused;
  }

  /** Opens a touch menu over a running sortie; the weapons only when there is a choice. */
  openQuickMenu(menu: QuickMenu): void {
    const { sortie } = this;
    if (isNil(sortie) || this.paused || sortie.world.status !== 'playing') {
      return;
    }
    if (menu === 'weapons' && sortie.world.loadout.arsenal.length < 2) {
      return;
    }
    this.quickMenu = menu;
  }

  closeQuickMenu(): void {
    this.quickMenu = undefined;
  }

  /** A special picked from the touch menu: it fires as the menu closes and the sortie goes on. */
  chooseSpecial(special: SpecialKind): void {
    this.triggerSpecial(special);
    this.closeQuickMenu();
  }

  /** A weapon picked from the touch menu: the ship switches to it as the sortie goes on. */
  chooseWeapon(weapon: FrontWeaponKind): void {
    this.sortie?.selectWeapon(weapon);
    this.closeQuickMenu();
  }

  pause(): void {
    if (!this.paused) {
      this.togglePause();
    }
  }

  triggerSpecial(special: SpecialKind): void {
    this.sortie?.triggerSpecial(special);
  }

  selectWeapon(weapon: FrontWeaponKind): void {
    if (!this.paused) {
      this.sortie?.selectWeapon(weapon);
    }
  }

  dispose(): void {
    this.endSortie();
  }

  private handleTick(events: readonly SimEvent[]): void {
    for (const event of events) {
      if (event.kind === 'hint') {
        this.flash(
          () => (this.hint = event.hint),
          () => (this.hint = undefined),
          HINT_SECONDS
        );
      }
      if (event.kind === 'warning') {
        this.flash(
          () => (this.warning = true),
          () => (this.warning = false),
          WARNING_SECONDS
        );
      }
    }
    this.ticksSinceHud += 1;
    if (this.ticksSinceHud >= HUD_TICKS) {
      this.ticksSinceHud = 0;
      this.worldAtom.reportChanged();
    }
    const world = this.sortie?.world;
    if (!isNil(world) && (world.status === 'cleared' || world.status === 'failed')) {
      this.later(() => this.finishSortie(world), RESULTS_DELAY_MS[world.status]);
    }
  }

  private finishSortie(world: World): void {
    if (this.sortie?.world !== world || this.screen.kind !== 'sortie') {
      return;
    }
    const level = world.level;
    const outcome = outcomeOf(world);
    const reward = rewardOf(this.save, level, outcome);
    this.persist(applyRun(this.save, level, outcome));
    this.endSortie();
    this.screen = { kind: 'results', levelId: level.id, outcome, reward };
  }

  private flash(show: () => void, hide: () => void, seconds: number): void {
    show();
    this.later(hide, seconds * MS_PER_SECOND);
  }

  private later(action: () => void, delayMs: number): void {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      runInAction(action);
    }, delayMs);
    this.timers.add(id);
  }

  private endSortie(): void {
    const world = this.sortie?.world;
    if (!isNil(world)) {
      this.persist(
        keepChargesLeft(this.save, world.level, {
          cheated: world.stats.cheated,
          chargesLeft: boughtChargesLeft(world.player.charges),
        })
      );
    }
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers.clear();
    this.sortie = undefined;
    this.paused = false;
  }

  private persist(save: SaveData): void {
    this.save = save;
    this.storage.write(save);
  }
}
