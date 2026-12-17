import { assert } from '@frozik/utils/assert/assert';
import { isNil } from 'lodash-es';
import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { chargesLeft } from './charges';
import { createWorld } from './create-world';
import { stepWorld } from './step';
import type { PlayerInput, World } from './world';

const TICK = 1 / 60;

function armedPilot(): World {
  const owned = { power: 1, charges: 2 };
  const save = { ...NEW_PILOT, specials: { shield: owned, missiles: owned, ring: owned } };
  const world = createWorld(getLevel('S1-L1'), deriveLoadout(save));
  world.player.invulnerable = 1e9;
  return world;
}

function step(world: World, special: PlayerInput['special'] = undefined): void {
  world.player.invulnerable = 1e9;
  stepWorld(world, { moveX: 0, moveY: 0, special }, TICK);
}

const shotsOf = (world: World, kind: 'missile' | 'ring') =>
  world.playerShots.filter(shot => shot.kind === kind);

describe('missiles special', () => {
  it('launches as many missiles as the level sets and spends a charge', () => {
    const world = armedPilot();
    const chargesBefore = chargesLeft(world.player.charges.missiles);
    step(world, 'missiles');
    expect(shotsOf(world, 'missile')).toHaveLength(world.level.salvoMissiles);
    expect(shotsOf(world, 'ring')).toHaveLength(0);
    expect(chargesLeft(world.player.charges.missiles)).toBe(chargesBefore - 1);
  });

  it('steers the missiles onto an enemy off to the side', () => {
    const world = armedPilot();
    step(world, 'missiles');
    world.asteroids.push({
      x: world.player.x + 160,
      y: world.player.y - 200,
      radius: 14,
      hp: 1000,
      maxHp: 1000,
      alive: true,
      hitFlash: 0,
      vx: 0,
      vy: 0,
      rotation: 0,
      spin: 0,
      seed: 1,
    });
    const target = world.asteroids[world.asteroids.length - 1];
    const offCourse = (shot: { x: number; y: number; vx: number; vy: number }): number => {
      const heading = Math.atan2(shot.vx, shot.vy);
      const wanted = Math.atan2(target.x - shot.x, target.y - shot.y);
      return Math.abs(Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading)));
    };
    const before = shotsOf(world, 'missile').map(offCourse);
    for (let tick = 0; tick < 12; tick++) {
      step(world);
    }
    const after = shotsOf(world, 'missile').map(offCourse);
    expect(after.every((error, index) => error < (before[index] ?? 0) || error < 0.05)).toBe(true);
  });
});

describe('ring special', () => {
  it('throws round shots out on every side of the ship and spends a charge', () => {
    const world = armedPilot();
    const chargesBefore = chargesLeft(world.player.charges.ring);
    step(world, 'ring');
    const ring = shotsOf(world, 'ring');
    expect(ring).toHaveLength(world.loadout.ringShots);
    expect(ring.some(shot => shot.vy > 0)).toBe(true);
    expect(ring.some(shot => shot.vy < 0)).toBe(true);
    expect(ring.some(shot => shot.vx > 0)).toBe(true);
    expect(ring.some(shot => shot.vx < 0)).toBe(true);
    expect(shotsOf(world, 'missile')).toHaveLength(0);
    expect(chargesLeft(world.player.charges.ring)).toBe(chargesBefore - 1);
  });

  it('turns half its shots clockwise and half counterclockwise around the ship as it spreads', () => {
    const world = armedPilot();
    step(world, 'ring');
    const bearing = (shot: { x: number; y: number }): number =>
      Math.atan2(shot.x - world.player.x, world.player.y - shot.y);
    const distance = (shot: { x: number; y: number }): number =>
      Math.hypot(shot.x - world.player.x, shot.y - world.player.y);
    const ring = shotsOf(world, 'ring');
    const before = ring.map(shot => ({ bearing: bearing(shot), distance: distance(shot) }));
    for (let tick = 0; tick < 6; tick++) {
      step(world);
    }
    const turns = ring.map((shot, index) => {
      const delta = bearing(shot) - before[index].bearing;
      expect(distance(shot)).toBeGreaterThan(before[index].distance);
      return Math.sign(Math.atan2(Math.sin(delta), Math.cos(delta)));
    });
    expect(turns.filter(turn => turn > 0)).toHaveLength(ring.length / 2);
    expect(turns.filter(turn => turn < 0)).toHaveLength(ring.length / 2);
  });

  it('wipes out the enemy shots its round shots pass through', () => {
    const world = armedPilot();
    step(world, 'ring');
    const [ring] = shotsOf(world, 'ring');
    assert(!isNil(ring));
    world.enemyShots.push({
      projectile: 'orb',
      tint: 'enemy',
      element: undefined,
      damageScale: 1,
      homingSeconds: 0,
      x: ring.x + ring.vx * TICK,
      y: ring.y + ring.vy * TICK,
      radius: 4,
      vx: 0,
      vy: 0,
      age: 0,
      dead: false,
    });
    step(world);
    expect(world.enemyShots).toHaveLength(0);
    expect(shotsOf(world, 'ring')).toHaveLength(world.loadout.ringShots);
  });
});
