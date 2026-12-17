import { createFixedStepSimulation } from '@frozik/utils/simulation/fixedStepSimulation';
import { isNil } from 'lodash-es';

import type { Loadout, SpecialKind } from '../domain/hangar/loadout';
import type { LevelDefinition } from '../domain/level/level-definition';
import type { ControlSnapshot } from '../domain/ports/control-source';
import type { CheatCode } from '../domain/sim/cheat-code';
import { createWorld } from '../domain/sim/create-world';
import { TAIL_BELOW_CENTRE } from '../domain/sim/player-bounds';
import { isInFlight, stepWorld } from '../domain/sim/step';
import type { Sight, SimEvent, WeaponChoice, World } from '../domain/sim/world';

const TICKS_PER_SECOND = 60;
const TICK = 1 / TICKS_PER_SECOND;

/** A point in the window's own units, its top-left corner at the origin. */
export interface WindowPoint {
  readonly x: number;
  readonly y: number;
}

/** One sortie: the world, its fixed-step clock, and the controls turned into ship input. */
export class Sortie {
  readonly world: World;

  private readonly simulation = createFixedStepSimulation({
    ticksPerSecond: TICKS_PER_SECOND,
    isRunning: () => !this.isPaused() && isInFlight(this.world),
    step: () => this.tick(),
  });
  private aim: WindowPoint | undefined;
  private directionX = 0;
  private directionY = 0;
  private queuedSpecial: SpecialKind | undefined;
  private queuedWeapon: WeaponChoice | undefined;
  private queuedCheat: CheatCode | undefined;
  private events: SimEvent[] = [];

  constructor(
    level: LevelDefinition,
    loadout: Loadout,
    private readonly onTick: (events: readonly SimEvent[]) => void,
    private readonly isPaused: () => boolean
  ) {
    this.world = createWorld(level, loadout);
  }

  /** Feeds a frame's controls, with the finger already placed on the window, and runs the earned ticks. */
  advance(timeSeconds: number, controls: ControlSnapshot, aim: WindowPoint | undefined): void {
    this.directionX = controls.directionX;
    this.directionY = controls.directionY;
    this.aim = this.isPaused() ? undefined : aim;
    if (!this.isPaused()) {
      if (!isNil(controls.special)) {
        this.queuedSpecial = controls.special;
      }
      if (!isNil(controls.weapon)) {
        this.queuedWeapon = controls.weapon;
      }
      if (!isNil(controls.cheat)) {
        this.queuedCheat = controls.cheat;
      }
    }
    this.simulation.advance(timeSeconds);
  }

  showSight(sight: Sight): void {
    this.world.sight = sight;
  }

  triggerSpecial(special: SpecialKind): void {
    this.queuedSpecial = special;
  }

  selectWeapon(weapon: WeaponChoice): void {
    this.queuedWeapon = weapon;
  }

  /** Events since the previous call, for effects and sound. */
  drainEvents(): readonly SimEvent[] {
    const drained = this.events;
    this.events = [];
    return drained;
  }

  private tick(): void {
    const { player, loadout, cameraX } = this.world;
    const keyboardReach = loadout.speed * TICK;
    const { aim } = this;
    const aimX = isNil(aim) ? 0 : cameraX + aim.x - player.targetX;
    const aimY = isNil(aim) ? 0 : aim.y - TAIL_BELOW_CENTRE - player.targetY;
    stepWorld(
      this.world,
      {
        moveX: aimX + this.directionX * keyboardReach,
        moveY: aimY + this.directionY * keyboardReach,
        special: this.queuedSpecial,
        weapon: this.queuedWeapon,
        cheat: this.queuedCheat,
      },
      TICK
    );
    this.queuedSpecial = undefined;
    this.queuedWeapon = undefined;
    this.queuedCheat = undefined;
    this.events.push(...this.world.events);
    this.onTick(this.world.events);
  }
}
