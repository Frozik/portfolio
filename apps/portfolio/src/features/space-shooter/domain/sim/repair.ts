import { isNil } from 'lodash-es';

import { ENEMIES, isEnemyId } from '../content/enemies';
import type { World } from './world';

/** Repair drones mend every other ship within their reach, never past its full health. */
export function repairAround(world: World, dt: number): void {
  for (const medic of world.air) {
    const repairs = medic.alive && isEnemyId(medic.look) ? ENEMIES[medic.look].repairs : undefined;
    if (isNil(repairs) || medic.y < 0) {
      continue;
    }
    for (const unit of world.air) {
      if (unit === medic || !unit.alive || unit.hp >= unit.maxHp) {
        continue;
      }
      if (Math.hypot(unit.x - medic.x, unit.y - medic.y) <= repairs.radius) {
        unit.hp = Math.min(unit.maxHp, unit.hp + repairs.perSecond * dt);
      }
    }
  }
}
