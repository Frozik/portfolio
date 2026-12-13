import { isNil } from 'lodash-es';
import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { coreOf } from './boss';
import { createWorld } from './create-world';
import { stepWorld } from './step';
import type { PlayerInput } from './world';

const TICK = 1 / 60;
const idle: PlayerInput = { moveX: 0, moveY: 0, special: undefined };

describe('combat', () => {
  it('does not wear down a boss the ship sits on while it cannot be hurt', () => {
    const level = getLevel('S1-L4');
    const world = createWorld(level, deriveLoadout(NEW_PILOT));
    world.scroll = level.boss?.at ?? 0;
    stepWorld(world, idle, TICK);
    const { boss } = world;
    const core = isNil(boss) ? undefined : coreOf(boss);
    if (isNil(boss) || isNil(core)) {
      throw new Error('the boss did not arrive');
    }
    world.player.invulnerable = 10;
    for (let tick = 0; tick < 60; tick++) {
      world.player.x = core.x;
      world.player.y = core.y;
      world.player.targetX = core.x;
      world.player.targetY = core.y;
      boss.invulnerable = 0;
      world.playerShots = [];
      stepWorld(world, idle, TICK);
    }
    expect(core.hp).toBeGreaterThan(core.maxHp * 0.9);
  });

  it('drops an enemy beam whose gun is destroyed before it fires', () => {
    const world = createWorld(getLevel('S1-L1'), deriveLoadout(NEW_PILOT));
    world.enemyBeams.push({
      owner: { kind: 'unit', id: 9999 },
      muzzleX: 0,
      muzzleY: 0,
      scarTimer: 0,
      tint: 'laser',
      x: world.player.x,
      y: 0,
      angle: 0,
      sweep: 0,
      width: 10,
      damagePerSecond: 40,
      telegraph: 0.8,
      duration: 0.8,
      age: 0,
    });
    stepWorld(world, idle, TICK);
    expect(world.enemyBeams).toEqual([]);
  });
});
