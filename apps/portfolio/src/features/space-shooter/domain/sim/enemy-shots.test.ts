import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import type { ShotTuning } from '../content/weapon';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { createWorld } from './create-world';
import { worldEmitter } from './emitter';
import { moveEnemyShots, shotDamage } from './enemy-shots';
import type { EnemyShot, World } from './world';

const TICK = 1 / 60;
const HOMING_SECONDS = 2;

function worldWithRocketBeside(tuning?: ShotTuning): {
  readonly world: World;
  readonly rocket: EnemyShot;
} {
  const level = { ...getLevel('S1-L1'), homingSeconds: HOMING_SECONDS };
  const world = createWorld(level, deriveLoadout(NEW_PILOT));
  world.player.x = 270;
  world.player.y = 400;
  world.enemyShots = [];
  worldEmitter(world, { owner: { kind: 'unit', id: 1 }, x: 0, y: 0 }).shot(
    tuning,
    'rocket',
    410,
    400,
    Math.PI
  );
  const [rocket] = world.enemyShots;
  return { world, rocket };
}

function fly(world: World, rocket: EnemyShot, seconds: number): void {
  for (let tick = 0; tick < Math.round(seconds / TICK); tick++) {
    moveEnemyShots(world, TICK);
    rocket.dead = false;
    world.enemyShots = [rocket];
  }
}

const headingOf = (shot: EnemyShot): number => Math.atan2(shot.vx, shot.vy);

describe('homing rockets', () => {
  it('turn after the ship for as long as the level lets them', () => {
    const { world, rocket } = worldWithRocketBeside();
    fly(world, rocket, HOMING_SECONDS - 0.5);
    const before = headingOf(rocket);
    fly(world, rocket, 0.25);
    expect(headingOf(rocket)).not.toBeCloseTo(before, 3);
  });

  it('fly straight on once the level’s homing time is over', () => {
    const { world, rocket } = worldWithRocketBeside();
    fly(world, rocket, HOMING_SECONDS + 0.1);
    const before = headingOf(rocket);
    world.player.x = 100;
    fly(world, rocket, 0.5);
    expect(headingOf(rocket)).toBeCloseTo(before, 6);
  });
});

describe('a gun’s own tuning', () => {
  it('cuts its rockets’ homing short of the level’s time', () => {
    const { world, rocket } = worldWithRocketBeside({ homingSeconds: 0.5 });
    fly(world, rocket, 0.6);
    const before = headingOf(rocket);
    world.player.x = 100;
    fly(world, rocket, 0.5);
    expect(headingOf(rocket)).toBeCloseTo(before, 6);
  });

  it('scales its shots’ damage and speed', () => {
    const plain = worldWithRocketBeside().rocket;
    const tuned = worldWithRocketBeside({ damage: 1.5, speed: 0.5 }).rocket;
    expect(shotDamage(tuned)).toBeCloseTo(shotDamage(plain) * 1.5);
    expect(Math.hypot(tuned.vx, tuned.vy)).toBeCloseTo(Math.hypot(plain.vx, plain.vy) * 0.5);
  });
});
