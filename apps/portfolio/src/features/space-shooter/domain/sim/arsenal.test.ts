import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { createWorld } from './create-world';
import { activeWeapon } from './player-weapons';
import { stepWorld } from './step';
import type { PlayerInput, World } from './world';

const TICK = 1 / 60;

function armedWorld(): World {
  const save = {
    ...NEW_PILOT,
    weapons: { impulse: 3, plasma: 5, vortex: 2 },
    equipped: 'plasma' as const,
  };
  return createWorld(getLevel('S1-L1'), deriveLoadout(save));
}

function choose(world: World, weapon: PlayerInput['weapon']): void {
  stepWorld(world, { moveX: 0, moveY: 0, special: undefined, weapon }, TICK);
}

describe('switching weapons in flight', () => {
  it('starts with the weapon equipped in the hangar and knows every bought one', () => {
    const world = armedWorld();
    expect(activeWeapon(world)).toEqual({ kind: 'plasma', level: 5 });
    expect(world.loadout.arsenal.map(weapon => weapon.kind)).toEqual([
      'impulse',
      'plasma',
      'vortex',
    ]);
  });

  it('switches to another bought weapon at the level it was bought to', () => {
    const world = armedWorld();
    choose(world, 'impulse');
    expect(activeWeapon(world)).toEqual({ kind: 'impulse', level: 3 });
  });

  it('switches to the weapon at a slot of the arsenal and ignores an empty slot', () => {
    const world = armedWorld();
    choose(world, { slot: 2 });
    expect(activeWeapon(world).kind).toBe('vortex');
    choose(world, { slot: 5 });
    expect(activeWeapon(world).kind).toBe('vortex');
    choose(world, { slot: 0 });
    expect(activeWeapon(world).kind).toBe('impulse');
  });

  it('cycles through the bought weapons in order and wraps around', () => {
    const world = armedWorld();
    choose(world, 'next');
    expect(activeWeapon(world).kind).toBe('vortex');
    choose(world, 'next');
    expect(activeWeapon(world).kind).toBe('impulse');
  });

  it('ignores a weapon the pilot does not own', () => {
    const world = armedWorld();
    choose(world, 'beam');
    expect(activeWeapon(world).kind).toBe('plasma');
  });
});
