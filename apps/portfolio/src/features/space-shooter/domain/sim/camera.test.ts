import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { createWorld } from './create-world';
import { stepWorld } from './step';
import type { World } from './world';

const TICK = 1 / 60;
const STEP = 4;

function startWorld(): World {
  return createWorld(getLevel('S1-L1'), deriveLoadout(NEW_PILOT));
}

function fly(world: World, moveX: number, ticks: number): void {
  for (let tick = 0; tick < ticks; tick++) {
    stepWorld(world, { moveX, moveY: 0, special: undefined }, TICK);
  }
}

describe('camera', () => {
  it('stays put while the ship moves inside the window', () => {
    const world = startWorld();
    const start = world.cameraX;
    fly(world, STEP, 20);
    expect(world.cameraX).toBe(start);
  });

  it('is pushed by the ship once it comes within a tenth of the window from the edge', () => {
    const world = startWorld();
    const { width } = world.level.view;
    fly(world, STEP, 45);
    expect(world.player.x).toBeCloseTo(world.cameraX + width * 0.9);
    expect(world.cameraX).toBeGreaterThan(0);
  });

  it('lets the ship reach the field edge once the window meets it', () => {
    const world = startWorld();
    const { view, field } = world.level;
    fly(world, STEP, 200);
    expect(world.cameraX).toBe(field.width - view.width);
    expect(world.player.x).toBeGreaterThan(world.cameraX + view.width * 0.9);
  });

  it('keeps the window where the ship left it when it turns back', () => {
    const world = startWorld();
    fly(world, STEP, 45);
    const pushed = world.cameraX;
    fly(world, -STEP, 20);
    expect(world.cameraX).toBeGreaterThanOrEqual(pushed);
  });
});
