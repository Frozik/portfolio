import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { createWorld } from './create-world';
import { createEnemyShot, traitsOf } from './enemy-shots';
import { launchAirGroup } from './spawn-air';
import { stepWorld } from './step';
import type { AirUnit, PlayerInput, World } from './world';

const TICK = 1 / 60;
const idle: PlayerInput = { moveX: 0, moveY: 0, special: undefined };

function quietWorld(): World {
  const world = createWorld(getLevel('S1-L1'), deriveLoadout(NEW_PILOT));
  world.player.barrier = 0;
  world.air = [];
  world.ground = [];
  return world;
}

/** One unarmed enemy hanging where it is put, every tick; the level's own waves are kept out. */
function hangEnemy(world: World): AirUnit {
  let enemy: AirUnit | undefined;
  launchAirGroup(
    world,
    {
      waveId: undefined,
      enemy: 'drone',
      count: 1,
      formation: { type: 'pair' },
      movement: { id: 'drop-hover-leave' },
      weapons: [],
      carriers: [],
    },
    unit => {
      enemy = unit;
    }
  );
  if (!enemy) {
    throw new Error('the enemy did not launch');
  }
  enemy.hp = 50;
  return enemy;
}

function fly(
  world: World,
  ticks: number,
  hold?: { readonly unit: AirUnit; x: number; y: number }
): void {
  for (let tick = 0; tick < ticks; tick++) {
    world.air = world.air.filter(unit => unit === hold?.unit);
    world.ground = [];
    if (hold) {
      hold.unit.x = hold.x;
      hold.unit.y = hold.y;
    }
    stepWorld(world, idle, TICK);
  }
}

describe('hits on the ship', () => {
  it('lets every shot that lands hurt, even one right after another', () => {
    const world = quietWorld();
    const { x, y } = world.player;
    const traits = traitsOf(undefined, 0, 'kinetic');
    world.enemyShots.push(createEnemyShot('orb', x, y, 0, traits));
    fly(world, 1);
    const afterFirst = world.player.hull;
    world.enemyShots.push(createEnemyShot('orb', world.player.x, world.player.y, 0, traits));
    fly(world, 1);
    expect(afterFirst).toBeLessThan(100);
    expect(world.player.hull).toBeLessThan(afterFirst);
  });

  it('burns the ship for as long as it stays in a beam', () => {
    const world = quietWorld();
    const gun = hangEnemy(world);
    world.enemyBeams.push({
      owner: { kind: 'unit', id: gun.id },
      muzzleX: 0,
      muzzleY: 0,
      scarTimer: 0,
      tint: 'laser',
      x: world.player.x,
      y: 0,
      angle: 0,
      sweep: 0,
      width: 10,
      damagePerSecond: 30,
      telegraph: 0,
      duration: 5,
      age: 0,
    });
    const before = world.player.hull;
    fly(world, 60, { unit: gun, x: world.player.x, y: 40 });
    expect(before - world.player.hull).toBeGreaterThan(25);
  });

  it('wears down both the ship and the enemy for as long as they touch', () => {
    const world = quietWorld();
    const enemy = hangEnemy(world);
    const hold = { unit: enemy, x: world.player.x, y: world.player.y };
    fly(world, 30, hold);
    const hullHalfway = world.player.hull;
    const enemyHalfway = enemy.hp;
    fly(world, 30, hold);
    expect(hullHalfway).toBeLessThan(100);
    expect(world.player.hull).toBeLessThan(hullHalfway);
    expect(enemyHalfway).toBeLessThan(50);
    expect(enemy.hp).toBeLessThan(enemyHalfway);
  });
});
