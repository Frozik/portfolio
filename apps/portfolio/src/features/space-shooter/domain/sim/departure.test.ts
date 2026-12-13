import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { createWorld } from './create-world';
import { worldEmitter } from './emitter';
import { stepWorld } from './step';
import type { PlayerInput, World } from './world';

const TICK = 1 / 60;
const idle: PlayerInput = { moveX: 0, moveY: 0, special: undefined };

function worldAtTrackEnd(): World {
  const level = getLevel('S1-L1');
  const world = createWorld(level, deriveLoadout(NEW_PILOT));
  world.scroll = level.track.length;
  return world;
}

describe('leaving the level', () => {
  it('stops firing and ignores the controls once the level is done', () => {
    const world = worldAtTrackEnd();
    stepWorld(world, idle, TICK);
    expect(world.status).toBe('departing');
    world.playerShots = [];
    const x = world.player.x;
    for (let tick = 0; tick < 20; tick++) {
      stepWorld(world, { moveX: 10, moveY: 10, special: 'shield' }, TICK);
    }
    expect(world.playerShots).toHaveLength(0);
    expect(world.player.x).toBe(x);
    expect(world.player.shieldTime).toBe(0);
  });

  it('flies forward faster and faster', () => {
    const world = worldAtTrackEnd();
    stepWorld(world, idle, TICK);
    const start = world.player.y;
    stepWorld(world, idle, TICK);
    const firstStep = start - world.player.y;
    for (let tick = 0; tick < 20; tick++) {
      stepWorld(world, idle, TICK);
    }
    const before = world.player.y;
    stepWorld(world, idle, TICK);
    expect(firstStep).toBeGreaterThan(0);
    expect(before - world.player.y).toBeGreaterThan(firstStep);
  });

  it('counts the level cleared only after the ship is gone past the top of the window', () => {
    const world = worldAtTrackEnd();
    let ticks = 0;
    while (world.status === 'departing' || ticks === 0) {
      stepWorld(world, idle, TICK);
      ticks += 1;
      if (world.status === 'departing') {
        expect(world.player.y).toBeGreaterThan(-world.level.view.height);
      }
    }
    expect(world.status).toBe('cleared');
    expect(world.player.y).toBeLessThan(0);
    expect(ticks).toBeGreaterThan(30);
  });

  it('cannot be hurt on the way out', () => {
    const world = worldAtTrackEnd();
    stepWorld(world, idle, TICK);
    const { hull, barrier } = world.player;
    worldEmitter(world, { owner: { kind: 'unit', id: 1 }, x: 0, y: 0 }).shot(
      undefined,
      'orb-large',
      world.player.x,
      world.player.y,
      0
    );
    stepWorld(world, idle, TICK);
    expect(world.player.hull).toBe(hull);
    expect(world.player.barrier).toBe(barrier);
  });
});
