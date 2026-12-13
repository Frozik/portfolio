import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import type { PickupId } from '../content/pickups';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { BARRIER_CELL_SHARE } from './collect';
import { createWorld } from './create-world';
import { stepWorld } from './step';
import type { World } from './world';

const TICK = 1 / 60;
const idle = { moveX: 0, moveY: 0, special: undefined } as const;

function startWorld(): World {
  const world = createWorld(getLevel('S1-L1'), deriveLoadout(NEW_PILOT));
  world.player.invulnerable = 1e9;
  return world;
}

function pick(world: World, pickup: PickupId): void {
  world.pickups.push({
    pickup,
    x: world.player.x,
    y: world.player.y,
    radius: 8,
    vx: 0,
    vy: 0,
    age: 0,
    pulled: false,
    taken: false,
  });
  stepWorld(world, idle, TICK);
}

function wait(world: World, seconds: number): void {
  for (let tick = 0; tick < Math.round(seconds / TICK); tick++) {
    world.player.invulnerable = 1e9;
    stepWorld(world, idle, TICK);
  }
}

describe('barrier', () => {
  it('does not come back on its own once knocked down', () => {
    const world = startWorld();
    world.player.barrier = 0;
    wait(world, 10);
    expect(world.player.barrier).toBe(0);
  });

  it('is restored by a barrier cell, never past full', () => {
    const world = startWorld();
    world.player.barrier = 0;
    pick(world, 'barrier-cell');
    expect(world.player.barrier).toBeCloseTo(world.loadout.barrier * BARRIER_CELL_SHARE);
    pick(world, 'barrier-cell');
    pick(world, 'barrier-cell');
    expect(world.player.barrier).toBe(world.loadout.barrier);
  });

  it('leaves a damaged hull as it is: no pickup repairs it', () => {
    const world = startWorld();
    world.player.hull = 40;
    pick(world, 'barrier-cell');
    pick(world, 'boost');
    expect(world.player.hull).toBe(40);
  });
});
