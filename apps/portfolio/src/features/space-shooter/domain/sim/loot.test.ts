import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { createWorld } from './create-world';
import { dropLoot, SPECIAL_CHARGES } from './loot';
import type { World } from './world';

const KILLS = 40;

function worldWithChance(specialDropChance: number): World {
  const level = { ...getLevel('S1-L1'), specialDropChance };
  return createWorld(level, deriveLoadout(NEW_PILOT));
}

const chargesDropped = (world: World): number =>
  world.pickups.filter(item => SPECIAL_CHARGES.includes(item.pickup)).length;

describe('special charges from enemies', () => {
  it('fall from every tough enemy when the level sets the chance to one', () => {
    const world = worldWithChance(1);
    for (let kill = 0; kill < KILLS; kill++) {
      dropLoot(world, 100, 100, 0, 'elite', false);
    }
    expect(chargesDropped(world)).toBe(KILLS);
  });

  it('never fall when the level sets the chance to zero', () => {
    const world = worldWithChance(0);
    for (let kill = 0; kill < KILLS; kill++) {
      dropLoot(world, 100, 100, 0, 'elite', false);
    }
    expect(chargesDropped(world)).toBe(0);
  });

  it('never fall from ordinary enemies', () => {
    const world = worldWithChance(1);
    for (let kill = 0; kill < KILLS; kill++) {
      dropLoot(world, 100, 100, 0, 'common', false);
    }
    expect(chargesDropped(world)).toBe(0);
  });
});
