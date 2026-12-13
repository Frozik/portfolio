import { isNil } from 'lodash-es';
import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { coreOf } from './boss';
import { createWorld } from './create-world';
import { stepWorld } from './step';
import { collectTargets, hurt } from './targets';
import type { World } from './world';

const TICK = 1 / 60;
const idle = { moveX: 0, moveY: 0, special: undefined } as const;

function worldWithBossDown(): World {
  const level = getLevel('S1-L4');
  const world = createWorld(level, deriveLoadout(NEW_PILOT));
  world.scroll = level.boss?.at ?? 0;
  world.player.invulnerable = 1e9;
  stepWorld(world, idle, TICK);
  const { boss } = world;
  const core = isNil(boss) ? undefined : coreOf(boss);
  if (isNil(boss) || isNil(core)) {
    throw new Error('the boss did not arrive');
  }
  boss.invulnerable = 0;
  const target = collectTargets(world).find(candidate => candidate.body === core);
  if (isNil(target)) {
    throw new Error('the core cannot be hit');
  }
  world.pickups = [];
  hurt(world, target, core.hp + 1, false);
  return world;
}

function wait(world: World, seconds: number): void {
  for (let tick = 0; tick < Math.round(seconds / TICK); tick++) {
    world.player.invulnerable = 1e9;
    stepWorld(world, idle, TICK);
  }
}

describe('after the boss falls', () => {
  it('leaves a hoard of coins to collect', () => {
    const world = worldWithBossDown();
    const coins = world.pickups.filter(item => item.pickup.startsWith('credit-'));
    expect(coins.length).toBeGreaterThan(15);
  });

  it('gives the level’s outro time to collect, then the ship flies off whatever track is left', () => {
    const world = worldWithBossDown();
    const outro = world.level.boss?.outroSeconds ?? 0;
    wait(world, outro - 0.5);
    expect(world.status).toBe('playing');
    wait(world, 1);
    expect(world.status).toBe('departing');
    expect(world.scroll).toBeLessThan(world.level.track.length);
  });
});
