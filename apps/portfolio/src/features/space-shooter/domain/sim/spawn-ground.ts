import { isNil } from 'lodash-es';

import { STRUCTURES } from '../content/structures';
import { TURRETS, type TurretId } from '../content/turrets';
import { turretHealthOf } from '../level/enemy-force';
import { footprintOf } from '../level/footprint';
import type { GroundPlacement, LevelDefinition } from '../level/level-definition';
import { createWeaponState } from './enemy-fire';
import type { GroundUnit, World } from './world';

const HIDDEN_TARGET_HP = 6;

function turretOf(placement: GroundPlacement): TurretId | undefined {
  if (placement.kind === 'turret') {
    return placement.turret;
  }
  if (placement.kind === 'anchored-asteroid') {
    return placement.turret;
  }
  return undefined;
}

function hpOf(
  level: LevelDefinition,
  placement: GroundPlacement,
  turret: TurretId | undefined
): number | undefined {
  if (!isNil(turret)) {
    return turretHealthOf(level, turret);
  }
  if (placement.kind === 'structure') {
    return STRUCTURES[placement.structure].hp;
  }
  if (placement.kind === 'hidden-target') {
    return HIDDEN_TARGET_HP;
  }
  return undefined;
}

export function createGroundUnit(
  world: World,
  placement: GroundPlacement,
  index: number
): GroundUnit {
  const turret = turretOf(placement);
  const hp = hpOf(world.level, placement, turret);
  const weapons =
    placement.kind === 'turret' && !isNil(placement.weapons)
      ? placement.weapons
      : isNil(turret)
        ? []
        : TURRETS[turret].weapons;
  return {
    id: world.nextId++,
    index,
    placement,
    turret,
    destructible: !isNil(hp),
    x: placement.x,
    y: world.scroll - placement.at,
    radius:
      !isNil(turret) && placement.kind === 'turret'
        ? TURRETS[turret].headRadius + 6
        : footprintOf(placement),
    hp: hp ?? 1,
    maxHp: hp ?? 1,
    hitFlash: 0,
    alive: true,
    weapons: weapons.map(createWeaponState),
    aim: 0,
    rescueProgress: 0,
    rescued: false,
    gone: false,
  };
}
