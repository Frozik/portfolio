import { isNil } from 'lodash-es';
import { describe, expect, it } from 'vitest';

import { getLevel } from '../../domain/campaign/campaign';
import { deriveLoadout } from '../../domain/hangar/derive-loadout';
import { NEW_PILOT } from '../../domain/hangar/save-data';
import { footprintOf } from '../../domain/level/footprint';
import type { LevelId } from '../../domain/level/level-definition';
import { createBoss } from '../../domain/sim/boss';
import { createWorld } from '../../domain/sim/create-world';
import type { World } from '../../domain/sim/world';
import { SandwormHerd } from './sandworm-herd';
import { type Sandworm, sandwormHead } from './sandworm-motion';

const TICK = 1 / 60;
const TRACK_SPEED = 40;
/** The ridge over a worm is about this wide; its middle must stay at least this far off a ground object. */
const CLEAR_OF_GROUND = 13;

/** Flies the track at its pace, scenery only, and tells how many worms showed and how many are still about. */
function watch(world: World, seconds: number): { readonly shown: number; readonly left: number } {
  const herd = new SandwormHerd();
  const shown = new Set<Sandworm>();
  for (let tick = 0; tick < seconds / TICK; tick++) {
    world.scroll += TRACK_SPEED * TICK;
    herd.update(world, TICK);
    for (const worm of herd.all) {
      shown.add(worm);
    }
  }
  return { shown: shown.size, left: herd.all.length };
}

const worldOf = (id: LevelId): World => createWorld(getLevel(id), deriveLoadout(NEW_PILOT));

describe('sandworms', () => {
  it('crawl under the dunes of Mars now and then, each for a while', () => {
    const { shown, left } = watch(worldOf('S2-L1'), 150);
    expect(shown).toBeGreaterThanOrEqual(2);
    expect(shown).toBeLessThanOrEqual(5);
    expect(left).toBeLessThanOrEqual(1);
  });

  it('never crawl under anything standing on the ground', () => {
    for (const id of ['S2-L1', 'S2-L2', 'S2-L3', 'S2-L4'] as const) {
      const world = worldOf(id);
      const herd = new SandwormHerd();
      let closest = Number.POSITIVE_INFINITY;
      for (let tick = 0; tick < 150 / TICK; tick++) {
        world.scroll += TRACK_SPEED * TICK;
        herd.update(world, TICK);
        for (const worm of herd.all) {
          const head = sandwormHead(worm, world.scroll);
          for (const item of world.level.ground) {
            const gap = Math.hypot(head.x - item.x, head.y - (world.scroll - item.at));
            closest = Math.min(closest, gap - footprintOf(item));
          }
        }
      }
      expect(closest).toBeGreaterThan(CLEAR_OF_GROUND);
    }
  });

  it('never come up off sandy ground', () => {
    expect(watch(worldOf('S1-L1'), 150).shown).toBe(0);
  });

  it('stay away while a boss is fighting', () => {
    const world = worldOf('S2-L4');
    const encounter = world.level.boss;
    expect(encounter).toBeDefined();
    if (isNil(encounter)) {
      return;
    }
    world.boss = createBoss(world, encounter);
    expect(watch(world, 150).shown).toBe(0);
  });

  it('leave the game its own dice', () => {
    const world = worldOf('S2-L1');
    const before = world.random.next();
    const twin = worldOf('S2-L1');
    watch(twin, 150);
    expect(twin.random.next()).toBe(before);
  });
});
