import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { BOOST_SECONDS, MAX_BOOST } from './collect';
import { createWorld } from './create-world';
import { activeWeapon } from './player-weapons';
import { stepWorld } from './step';
import type { World } from './world';

const TICK = 1 / 60;
const idle = { moveX: 0, moveY: 0, special: undefined } as const;

function pilotWithPlasma(level: number): World {
  const save = {
    ...NEW_PILOT,
    weapons: { impulse: 1, plasma: level },
    equipped: 'plasma' as const,
  };
  const world = createWorld(getLevel('S1-L1'), deriveLoadout(save));
  world.player.invulnerable = 1e9;
  return world;
}

function pickBoost(world: World): void {
  world.pickups.push({
    pickup: 'boost',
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

describe('power boosts', () => {
  it('raise the bought weapon a level and never swap it for another', () => {
    const world = pilotWithPlasma(5);
    pickBoost(world);
    expect(activeWeapon(world)).toEqual({ kind: 'plasma', level: 6 });
  });

  it('stack their levels up to the limit', () => {
    const world = pilotWithPlasma(5);
    for (let index = 0; index < MAX_BOOST + 2; index++) {
      pickBoost(world);
    }
    expect(activeWeapon(world).level).toBe(5 + MAX_BOOST);
  });

  it('add their time to what is left, and the gauge spans the most there has been', () => {
    const world = pilotWithPlasma(5);
    pickBoost(world);
    pickBoost(world);
    expect(world.player.boostTime).toBeCloseTo(2 * BOOST_SECONDS, 1);
    wait(world, 2);
    pickBoost(world);
    expect(world.player.boostTime).toBeCloseTo(3 * BOOST_SECONDS - 2, 1);
    expect(world.player.boostPeak).toBeCloseTo(3 * BOOST_SECONDS - 2, 1);
    wait(world, 5);
    expect(world.player.boostPeak).toBeCloseTo(3 * BOOST_SECONDS - 2, 1);
  });

  it('wear off when their time is up', () => {
    const world = pilotWithPlasma(5);
    pickBoost(world);
    wait(world, BOOST_SECONDS - 1);
    expect(activeWeapon(world).level).toBe(6);
    wait(world, 1.5);
    expect(activeWeapon(world)).toEqual({ kind: 'plasma', level: 5 });
    expect(world.player.boostPeak).toBe(0);
  });
});
