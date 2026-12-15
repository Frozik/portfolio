import { describe, expect, it } from 'vitest';

import { CAMPAIGN } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import type { LevelDefinition } from '../level/level-definition';
import { createWorld } from './create-world';
import { stepWorld } from './step';
import type { PlayerInput } from './world';

const TICK = 1 / 60;
const LONGEST_WAIT = 30;
const idle: PlayerInput = { moveX: 0, moveY: 0, special: undefined };

function firstEnemySeconds(level: LevelDefinition): number {
  const world = createWorld(level, deriveLoadout(NEW_PILOT));
  while (world.time < LONGEST_WAIT) {
    stepWorld(world, idle, TICK);
    const ship = world.air.some(unit => unit.y >= 0);
    const gun = world.ground.some(unit => unit.turret !== undefined && unit.y >= 0);
    if (ship || gun) {
      return world.time;
    }
  }
  return Number.POSITIVE_INFINITY;
}

describe('the opening of a level', () => {
  it.each(CAMPAIGN.map(level => [level.id, level] as const))(
    '%s gives the pilot about five quiet seconds before the first enemy shows',
    (_id, level) => {
      const seconds = firstEnemySeconds(level);
      expect(seconds).toBeGreaterThanOrEqual(4);
      expect(seconds).toBeLessThanOrEqual(6);
    }
  );
});
