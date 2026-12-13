import { assertNever } from '@frozik/utils/assert/assertNever';

import { ENEMIES, type EnemyId } from '../content/enemies';
import type { FormationRef } from '../content/formations';
import type { MovementRef } from '../content/movements';
import type { WeaponSpec } from '../content/weapon';
import { screenToughness } from '../level/screen-time';
import { LINE_FIREPOWER } from './emitter';
import { createWeaponState } from './enemy-fire';
import { motionEnv } from './environment';
import { createMotion, entryPoint } from './motion';
import type { AirUnit, World } from './world';

export interface AirGroup {
  readonly waveId: string | undefined;
  readonly enemy: EnemyId;
  readonly count: number;
  readonly formation: FormationRef;
  readonly movement: MovementRef | undefined;
  readonly weapons: readonly WeaponSpec[] | undefined;
  readonly carriers: readonly number[];
}

interface Slot {
  readonly delay: number;
  readonly movement: MovementRef;
}

const WEDGE_DELAY = 0.2;

function slotsOf(group: AirGroup): readonly Slot[] {
  const base = group.movement ?? { id: ENEMIES[group.enemy].movement };
  const middle = (group.count - 1) / 2;
  return Array.from({ length: group.count }, (_, index): Slot => {
    const { formation } = group;
    switch (formation.type) {
      case 'chain':
        return { delay: index * formation.spacing, movement: base };
      case 'line':
        return {
          delay: 0,
          movement: { ...base, offsetX: (base.offsetX ?? 0) + (index - middle) * formation.gap },
        };
      case 'wedge':
        return {
          delay: Math.abs(index - middle) * WEDGE_DELAY,
          movement: { ...base, offsetX: (base.offsetX ?? 0) + (index - middle) * formation.gap },
        };
      case 'pair':
        return {
          delay: 0,
          movement: { ...base, mirror: index % 2 === 1 ? !base.mirror : base.mirror },
        };
      case 'single':
        return { delay: 0, movement: base };
      default:
        return assertNever(formation);
    }
  });
}

function createAirUnit(
  world: World,
  group: AirGroup,
  index: number,
  movement: MovementRef
): AirUnit {
  const spec = ENEMIES[group.enemy];
  const hp = spec.hp * (world.level.toughness ?? 1) * screenToughness(movement, world.level.view);
  const env = motionEnv(world);
  const start = entryPoint(movement, env);
  return {
    id: world.nextId++,
    look: group.enemy,
    waveId: group.waveId,
    x: start.x,
    y: start.y,
    radius: spec.radius,
    hp,
    maxHp: hp,
    hitFlash: 0,
    alive: true,
    gone: false,
    credits: spec.credits,
    drops: spec.drops,
    carrier: (spec.carrier ?? false) || group.carriers.includes(index),
    frontArmor: spec.frontArmor ?? 0,
    motion: createMotion(movement, env),
    weapons: (group.weapons ?? spec.weapons).map(createWeaponState),
    counted: true,
    firepower: LINE_FIREPOWER,
    hides: spec.hides ?? false,
    camouflage: 0,
  };
}

/** Puts a group into the world, the delayed members of a formation on the schedule. */
export function launchAirGroup(
  world: World,
  group: AirGroup,
  onSpawn: (unit: AirUnit) => void
): void {
  slotsOf(group).forEach((slot, index) => {
    const spawn = (): void => {
      const unit = createAirUnit(world, group, index, slot.movement);
      world.air.push(unit);
      world.stats.enemiesTotal += 1;
      onSpawn(unit);
    };
    if (slot.delay <= 0) {
      spawn();
    } else {
      world.scheduled.push({ at: world.time + slot.delay, spawn });
    }
  });
}

const SPLIT_SPREAD = 14;

/** The pieces of a ship that breaks apart, thrown out around where it died to dive on their own. */
export function scatterAirUnits(
  world: World,
  enemy: EnemyId,
  count: number,
  x: number,
  y: number
): void {
  const group: AirGroup = {
    waveId: undefined,
    enemy,
    count,
    formation: { type: 'single' },
    movement: undefined,
    weapons: undefined,
    carriers: [],
  };
  for (let index = 0; index < count; index++) {
    const unit = createAirUnit(world, group, index, { id: ENEMIES[enemy].movement });
    unit.x = x + (index - (count - 1) / 2) * SPLIT_SPREAD;
    unit.y = y;
    world.air.push(unit);
    world.stats.enemiesTotal += 1;
  }
}
