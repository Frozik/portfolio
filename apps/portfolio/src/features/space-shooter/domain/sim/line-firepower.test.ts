import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { PROJECTILES } from '../content/projectiles';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { createWorld } from './create-world';
import { shotDamage } from './enemy-shots';
import { launchAirGroup } from './spawn-air';
import { createGroundUnit } from './spawn-ground';
import { stepAirUnits, stepGroundUnits } from './units';
import type { EnemyShot, World } from './world';

const TICK = 1 / 60;
const LONGEST_WAIT_TICKS = 600;
const LINE_DAMAGE = 1.5;

function freshWorld(): World {
  const world = createWorld(getLevel('S1-L1'), deriveLoadout(NEW_PILOT));
  world.air = [];
  world.ground = [];
  world.enemyShots = [];
  return world;
}

function firstShot(world: World, step: (world: World, dt: number) => void): EnemyShot {
  for (let tick = 0; tick < LONGEST_WAIT_TICKS && world.enemyShots.length === 0; tick++) {
    step(world, TICK);
  }
  const [shot] = world.enemyShots;
  expect(shot).toBeDefined();
  return shot;
}

describe('the rank and file', () => {
  it('hit half as hard again as their guns do in the catalogue, from a ship', () => {
    const world = freshWorld();
    launchAirGroup(
      world,
      {
        waveId: undefined,
        enemy: 'gunner',
        count: 1,
        formation: { type: 'single' },
        movement: undefined,
        weapons: undefined,
        carriers: [],
      },
      unit => {
        unit.y = world.level.view.height / 3;
      }
    );
    const shot = firstShot(world, stepAirUnits);
    expect(shotDamage(shot)).toBeCloseTo(PROJECTILES[shot.projectile].damage * LINE_DAMAGE);
  });

  it('hit half as hard again as their guns do in the catalogue, from the ground', () => {
    const world = freshWorld();
    const turret = createGroundUnit(
      world,
      { kind: 'turret', turret: 'light', mount: 'pad', at: 0, x: 200 },
      0
    );
    world.ground.push(turret);
    const shot = firstShot(world, (inWorld, dt) => {
      turret.y = inWorld.level.view.height / 3;
      stepGroundUnits(inWorld, dt);
    });
    expect(shotDamage(shot)).toBeCloseTo(PROJECTILES[shot.projectile].damage * LINE_DAMAGE);
  });

  it('hold their fire while they are beside the window, where the player cannot see them', () => {
    const world = freshWorld();
    const besideWindow = world.cameraX + world.level.view.width + 40;
    const turret = createGroundUnit(
      world,
      { kind: 'turret', turret: 'light', mount: 'pad', at: 0, x: besideWindow },
      0
    );
    world.ground.push(turret);
    for (let tick = 0; tick < LONGEST_WAIT_TICKS; tick++) {
      turret.y = world.level.view.height / 3;
      turret.x = besideWindow;
      stepGroundUnits(world, TICK);
    }
    expect(world.enemyShots).toEqual([]);
    turret.x = world.cameraX + world.level.view.width / 2;
    expect(
      firstShot(world, (inWorld, dt) => {
        turret.y = inWorld.level.view.height / 3;
        stepGroundUnits(inWorld, dt);
      })
    ).toBeDefined();
  });
});
