import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { FIRE_PATTERNS } from '../content/fire-patterns';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { createWorld } from './create-world';
import { worldEmitter } from './emitter';
import { resolveEnemyWaves } from './enemy-waves';
import type { World } from './world';

const TICK = 1 / 60;
const PULSE = FIRE_PATTERNS['pulse-wave'];
if (PULSE.kind !== 'wave') {
  throw new Error('the pulse is not a wave');
}

/** The ship 200 below where the Hunter pulses arcs aimed `angle` from straight down. */
function wavesAbove(angle: number): World {
  const world = createWorld(getLevel('S1-L1'), deriveLoadout(NEW_PILOT));
  world.player.x = 270;
  world.player.y = 500;
  world.player.invulnerable = 0;
  if (PULSE.kind === 'wave') {
    worldEmitter(world, { owner: { kind: 'unit', id: 1 }, x: 0, y: 0 }).wave(
      undefined,
      PULSE,
      270,
      300,
      angle
    );
  }
  return world;
}

function spread(world: World, seconds: number): void {
  for (let step = 0; step < Math.round(seconds / TICK); step++) {
    world.player.invulnerable = 0;
    resolveEnemyWaves(world, TICK);
  }
}

const defence = (world: World): number => world.player.hull + world.player.barrier;

describe('pulse waves', () => {
  it('come as three arcs, each striking the ship once as it sweeps over it', () => {
    const world = wavesAbove(0);
    expect(world.enemyWaves).toHaveLength(3);
    const before = defence(world);
    spread(world, 4);
    expect(before - defence(world)).toBe(PULSE.damage * 3);
  });

  it('miss a ship off to the side of their arc', () => {
    const world = wavesAbove(Math.PI / 2);
    const before = defence(world);
    spread(world, 4);
    expect(defence(world)).toBe(before);
  });

  it('fade once they have spread their full reach', () => {
    const world = wavesAbove(0);
    spread(world, (PULSE.reach + PULSE.spacing * PULSE.count) / PULSE.speed + 0.1);
    expect(world.enemyWaves).toHaveLength(0);
  });
});
