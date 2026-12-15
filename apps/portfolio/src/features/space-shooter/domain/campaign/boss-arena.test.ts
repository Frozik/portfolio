import { isNil } from 'lodash-es';
import { describe, expect, it } from 'vitest';

import { BOSSES } from '../bosses/bosses';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { validateLevel } from '../level/validate-level';
import { createWorld } from '../sim/create-world';
import { stepWorld } from '../sim/step';
import type { PlayerInput } from '../sim/world';
import { BOSS_ARENA, getLevel, isLevelOpen } from './campaign';

const TICK = 1 / 60;
const idle: PlayerInput = { moveX: 0, moveY: 0, special: undefined };

function bossArrivalSeconds(id: (typeof BOSS_ARENA)[number]['id']): number {
  const world = createWorld(getLevel(id), deriveLoadout(NEW_PILOT));
  while (isNil(world.boss) && world.time < 10) {
    stepWorld(world, idle, TICK);
  }
  return world.time;
}

describe('boss arena', () => {
  it('holds a rehearsal of every boss', () => {
    expect(BOSS_ARENA.map(level => level.boss?.boss).toSorted()).toEqual(
      Object.keys(BOSSES).toSorted()
    );
  });

  it.each(BOSS_ARENA.map(level => [level.id, level] as const))(
    '%s brings the boss alone, two seconds after the start, open to a new pilot',
    (id, level) => {
      expect(validateLevel(level)).toEqual([]);
      expect(level.waves).toEqual([]);
      expect(level.ground).toEqual([]);
      expect(isLevelOpen(NEW_PILOT, level)).toBe(true);
      expect(bossArrivalSeconds(id)).toBeCloseTo(2, 1);
    }
  );
});
