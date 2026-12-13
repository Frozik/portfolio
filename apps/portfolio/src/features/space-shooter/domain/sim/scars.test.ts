import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import type { LevelId } from '../level/level-definition';
import { createWorld } from './create-world';
import { markScars, stepScars } from './scars';
import type { EnemyBeam, World } from './world';

const TICK = 1 / 60;

function worldOf(levelId: LevelId): World {
  return createWorld({ ...getLevel(levelId), waves: [], ground: [] }, deriveLoadout(NEW_PILOT));
}

function beamDownAt(x: number): EnemyBeam {
  return {
    owner: { kind: 'unit', id: 1 },
    muzzleX: 0,
    muzzleY: 0,
    scarTimer: 0,
    tint: 'cryo',
    x,
    y: 0,
    angle: 0,
    sweep: 0,
    width: 8,
    damagePerSecond: 0,
    telegraph: 0,
    duration: 5,
    age: 0.1,
  };
}

describe('marks a beam leaves', () => {
  it('lays frost along a beam on the ice moon, and frost slows the ship flying over it', () => {
    const world = worldOf('S5-L1');
    world.player.invulnerable = 0;
    markScars(world, beamDownAt(world.player.x), TICK);
    expect(world.scars.length).toBeGreaterThan(5);
    expect(world.scars.every(scar => scar.kind === 'frost')).toBe(true);
    stepScars(world, TICK);
    expect(world.player.chilled).toBeGreaterThan(0);
  });

  it('leaves nothing in open space', () => {
    const world = worldOf('S3-L1');
    markScars(world, beamDownAt(world.player.x), TICK);
    expect(world.scars).toEqual([]);
  });

  it('carries the marks down with the ground and lets them fade', () => {
    const world = worldOf('S7-L1');
    markScars(world, beamDownAt(100), TICK);
    const first = world.scars[0];
    const startY = first.y;
    world.scroll += 50;
    stepScars(world, TICK);
    expect(first.y).toBeCloseTo(startY + 50);
    stepScars(world, 5);
    expect(world.scars).toEqual([]);
  });
});
