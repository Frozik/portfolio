import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { chargesLeft } from './charges';
import { createWorld } from './create-world';
import { stepWorld } from './step';
import type { World } from './world';

const TICK = 1 / 60;

function sortie(levelShields: number, boughtShields: number): World {
  const level = {
    ...getLevel('S1-L1'),
    specialCharges: { shield: levelShields, missiles: 0, ring: 0 },
  };
  const save = {
    ...NEW_PILOT,
    specials: { ...NEW_PILOT.specials, shield: { power: 1, capacity: boughtShields } },
  };
  return createWorld(level, deriveLoadout(save));
}

function raiseShield(world: World): void {
  world.player.shieldTime = 0;
  stepWorld(world, { moveX: 0, moveY: 0, special: 'shield' }, TICK);
}

describe('special charges', () => {
  it('adds what the level gives to what the pilot bought', () => {
    const world = sortie(2, 3);
    expect(chargesLeft(world.player.charges.shield)).toBe(5);
  });

  it('spends the level’s charges before the bought ones', () => {
    const world = sortie(2, 3);
    raiseShield(world);
    raiseShield(world);
    expect(world.player.charges.shield).toEqual({ level: 0, bought: 3 });
    raiseShield(world);
    expect(world.player.charges.shield).toEqual({ level: 0, bought: 2 });
  });

  it('lets a special the pilot never bought be used on what the level gives', () => {
    const world = sortie(1, 0);
    const save = {
      ...NEW_PILOT,
      specials: { ...NEW_PILOT.specials, shield: { power: 0, capacity: 1 } },
    };
    const bare = createWorld(world.level, deriveLoadout(save));
    raiseShield(bare);
    expect(bare.player.shieldTime).toBeGreaterThan(0);
    expect(chargesLeft(bare.player.charges.shield)).toBe(0);
  });
});
