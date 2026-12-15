import { isNil } from 'lodash-es';
import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { isPartVulnerable } from './boss';
import { createWorld } from './create-world';
import { worldEmitter } from './emitter';
import { stepWorld } from './step';
import { collectTargets, hurt } from './targets';
import type { World } from './world';

const TICK = 1 / 60;
const idle = { moveX: 0, moveY: 0, special: undefined } as const;
const right = { moveX: 200, moveY: 0, special: undefined } as const;

function quietWorld(levelId: Parameters<typeof getLevel>[0] = 'S1-L1'): World {
  const world = createWorld(
    { ...getLevel(levelId), waves: [], ground: [] },
    deriveLoadout(NEW_PILOT)
  );
  world.player.invulnerable = 0;
  return world;
}

function run(world: World, seconds: number, input: typeof idle | typeof right = idle): void {
  for (let step = 0; step < Math.round(seconds / TICK); step++) {
    world.playerShots = [];
    stepWorld(world, input, TICK);
  }
}

describe('an EMP charge', () => {
  it('goes off in a ring that numbs the ship’s controls for a moment', () => {
    const world = quietWorld();
    const still = { speed: 0.01 };
    worldEmitter(world, { owner: { kind: 'unit', id: 1 }, x: 0, y: 0 }).shot(
      still,
      'emp-bomb',
      world.player.x,
      world.player.y - 50,
      Math.PI
    );
    run(world, 2);
    expect(world.player.stunned).toBeGreaterThan(0);
    const before = world.player.x;
    run(world, 0.3, right);
    expect(world.player.x).toBeCloseTo(before, 0);
    run(world, 1.5);
    run(world, 0.3, right);
    expect(world.player.x).toBeGreaterThan(before + 5);
  });
});

describe('a frost bolt', () => {
  it('slows the ship to half speed for a while', () => {
    const plain = quietWorld();
    const frozen = quietWorld();
    worldEmitter(frozen, { owner: { kind: 'unit', id: 1 }, x: 0, y: 0 }).shot(
      undefined,
      'frost-bolt',
      frozen.player.x,
      frozen.player.y - 10,
      0
    );
    run(frozen, 0.2);
    expect(frozen.player.chilled).toBeGreaterThan(0);
    const startPlain = plain.player.x;
    const startFrozen = frozen.player.x;
    run(plain, 0.5, right);
    run(frozen, 0.5, right);
    expect(frozen.player.x - startFrozen).toBeLessThan((plain.player.x - startPlain) * 0.7);
  });
});

describe('a shardling', () => {
  it('cracks into three chips when shot down', () => {
    const unitWorld = createWorld(getLevel('S5-L1'), deriveLoadout(NEW_PILOT));
    unitWorld.player.invulnerable = 1e9;
    for (
      let step = 0;
      step < 60 * 30 && !unitWorld.air.some(unit => unit.look === 'shardling' && unit.y > 0);
      step++
    ) {
      unitWorld.playerShots = [];
      stepWorld(unitWorld, idle, TICK);
    }
    const shardling = unitWorld.air.find(unit => unit.look === 'shardling' && unit.y > 0);
    const target = collectTargets(unitWorld).find(candidate => candidate.body === shardling);
    if (isNil(target)) {
      throw new Error('no shardling in reach');
    }
    hurt(unitWorld, target, 1e6, false);
    expect(unitWorld.air.filter(unit => unit.look === 'chip')).toHaveLength(3);
  });
});

describe('the Icebreaker’s generators', () => {
  it('stay down once shot down, and the core opens when both are gone', () => {
    const level = getLevel('S5-L4');
    const world = createWorld(level, deriveLoadout(NEW_PILOT));
    world.scroll = level.boss?.at ?? 0;
    world.player.invulnerable = 1e9;
    stepWorld(world, idle, TICK);
    const generator = world.boss?.parts.find(part => part.partId === 'generator-left');
    if (isNil(generator)) {
      throw new Error('no generator');
    }
    const boss = world.boss;
    const core = boss?.parts.find(part => part.role === 'core');
    if (isNil(boss) || isNil(core)) {
      throw new Error('no boss');
    }
    for (const part of boss.parts.filter(candidate => candidate.partId.startsWith('generator-'))) {
      part.alive = false;
    }
    for (let step = 0; step < 60 * 30; step++) {
      world.player.invulnerable = 1e9;
      world.playerShots = [];
      core.hp = core.maxHp;
      stepWorld(world, idle, TICK);
    }
    boss.invulnerable = 0;
    expect(generator.alive).toBe(false);
    expect(isPartVulnerable(world, boss, core)).toBe(true);
  });
});

describe('a repair drone', () => {
  it('mends the damaged ships around it', () => {
    const world = createWorld(getLevel('S6-L2'), deriveLoadout(NEW_PILOT));
    world.player.invulnerable = 1e9;
    for (
      let step = 0;
      step < 60 * 90 && !world.air.some(unit => unit.look === 'medic' && unit.y > 40);
      step++
    ) {
      world.playerShots = [];
      stepWorld(world, idle, TICK);
    }
    const medic = world.air.find(unit => unit.look === 'medic' && unit.y > 40);
    if (isNil(medic)) {
      throw new Error('no repair drone came');
    }
    const patient = { ...medic, id: -1, look: 'gunner', hp: 1, maxHp: 10 };
    world.air.push(patient);
    run(world, 0.5);
    expect(patient.hp).toBeGreaterThan(1);
  });
});

describe('a gravity well', () => {
  it('drags the ship towards itself while it is near', () => {
    const world = quietWorld();
    const still = { speed: 0.01 };
    const startX = world.player.x;
    worldEmitter(world, { owner: { kind: 'unit', id: 1 }, x: 0, y: 0 }).shot(
      still,
      'grav-mine',
      startX + 80,
      world.player.y,
      0
    );
    run(world, 1);
    expect(world.player.x).toBeGreaterThan(startX + 10);
  });
});

describe('an echo', () => {
  it('flies the player’s mirror image across the field', () => {
    const world = createWorld(getLevel('S10-L2'), deriveLoadout(NEW_PILOT));
    world.player.invulnerable = 1e9;
    for (
      let step = 0;
      step < 60 * 90 && !world.air.some(unit => unit.look === 'echo' && unit.y > 150);
      step++
    ) {
      world.playerShots = [];
      stepWorld(world, idle, TICK);
    }
    const echo = world.air.find(unit => unit.look === 'echo' && unit.y > 150);
    if (isNil(echo)) {
      throw new Error('no echo came');
    }
    world.player.x = 120;
    world.player.targetX = 120;
    run(world, 3);
    const middle = 270;
    expect(echo.x).toBeGreaterThan(middle);
  });
});
