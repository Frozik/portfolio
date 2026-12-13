import { createFixedStepSimulation } from '@frozik/utils/simulation/fixedStepSimulation';
import { isNil } from 'lodash-es';

import type { Loadout, SpecialKind } from '../domain/hangar/loadout';
import type { LevelDefinition } from '../domain/level/level-definition';
import type { ControlSnapshot } from '../domain/ports/control-source';
import type { CheatCode } from '../domain/sim/cheat-code';
import { createWorld } from '../domain/sim/create-world';
import { isInFlight, stepWorld } from '../domain/sim/step';
import type { SimEvent, WeaponChoice, World } from '../domain/sim/world';

const TICKS_PER_SECOND = 60;
const TICK = 1 / TICKS_PER_SECOND;
/** Pointer travel is scaled up a little: a thumb covers less of the screen than the ship needs to. */
const POINTER_GAIN = 1.25;

/** One sortie: the world, its fixed-step clock, and the controls turned into ship input. */
export class Sortie {
  readonly world: World;

  private readonly simulation = createFixedStepSimulation({
    ticksPerSecond: TICKS_PER_SECOND,
    isRunning: () => !this.isPaused() && isInFlight(this.world),
    step: () => this.tick(),
  });
  private pendingX = 0;
  private pendingY = 0;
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

  /** Feeds a frame's controls (pointer travel converted to window units) and runs the earned ticks. */
  advance(timeSeconds: number, controls: ControlSnapshot, unitsPerPixel: number): void {
    this.directionX = controls.directionX;
    this.directionY = controls.directionY;
    if (!this.isPaused()) {
      this.pendingX += controls.pointerDx * unitsPerPixel * POINTER_GAIN;
      this.pendingY += controls.pointerDy * unitsPerPixel * POINTER_GAIN;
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
    const keyboardReach = this.world.loadout.speed * TICK;
    stepWorld(
      this.world,
      {
        moveX: this.pendingX + this.directionX * keyboardReach,
        moveY: this.pendingY + this.directionY * keyboardReach,
        special: this.queuedSpecial,
        weapon: this.queuedWeapon,
        cheat: this.queuedCheat,
      },
      TICK
    );
    this.pendingX = 0;
    this.pendingY = 0;
    this.queuedSpecial = undefined;
    this.queuedWeapon = undefined;
    this.queuedCheat = undefined;
    this.events.push(...this.world.events);
    this.onTick(this.world.events);
  }
}
