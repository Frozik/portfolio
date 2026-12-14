import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import type { PickupId } from '../content/pickups';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { BOOST_SECONDS, MAX_BOOST, SURPLUS_CREDITS } from './collect';
import { createWorld } from './create-world';
import { stepWorld } from './step';
import type { World } from './world';

const TICK = 1 / 60;
const idle = { moveX: 0, moveY: 0, special: undefined } as const;

function quietWorld(): World {
  const world = createWorld(getLevel('S1-L1'), deriveLoadout(NEW_PILOT));
  world.player.invulnerable = 1e9;
  return world;
}

/** Picks one item up and answers the credits it paid. */
function pick(world: World, pickup: PickupId): number {
  const before = world.stats.credits;
  world.air = [];
  world.pickups = [
    {
      pickup,
      x: world.player.x,
      y: world.player.y,
      radius: 8,
      vx: 0,
      vy: 0,
      age: 0,
      pulled: false,
      taken: false,
    },
  ];
  stepWorld(world, idle, TICK);
  return world.stats.credits - before;
}

describe('pickups with nothing left to give', () => {
  it('pay coins for a barrier cell when the barrier is full, and nothing when it is worn', () => {
    const world = quietWorld();
    expect(pick(world, 'barrier-cell')).toBe(SURPLUS_CREDITS);
    world.player.barrier = 0;
    expect(pick(world, 'barrier-cell')).toBe(0);
    expect(world.player.barrier).toBeGreaterThan(0);
  });

  it('pay coins for a charge once the pool is full', () => {
    const world = quietWorld();
    let paid = 0;
    for (let index = 0; index < 10; index++) {
      paid += pick(world, 'charge:missiles');
    }
    expect(paid).toBeGreaterThan(0);
    expect(paid % SURPLUS_CREDITS).toBe(0);
    expect(pick(world, 'charge:missiles')).toBe(SURPLUS_CREDITS);
  });

  it('pay coins for a boost past the top level and still add its time', () => {
    const world = quietWorld();
    for (let index = 0; index < MAX_BOOST; index++) {
      expect(pick(world, 'boost')).toBe(0);
    }
    const timeBefore = world.player.boostTime;
    expect(pick(world, 'boost')).toBe(SURPLUS_CREDITS);
    expect(world.player.boostTime).toBeGreaterThan(timeBefore + BOOST_SECONDS - 1);
  });
});
