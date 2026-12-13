import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { FRONT_WEAPONS, MAX_WEAPON_LEVEL } from '../hangar/front-weapons';
import { NEW_PILOT } from '../hangar/save-data';
import { chargesLeft } from './charges';
import type { CheatCode } from './cheat-code';
import { createWorld } from './create-world';
import { activeWeapon } from './player-weapons';
import { stepWorld } from './step';
import type { PlayerInput, World } from './world';

const TICK = 1 / 60;

function freshWorld(): World {
  return createWorld(getLevel('S1-L1'), deriveLoadout(NEW_PILOT));
}

function step(world: World, input: Partial<PlayerInput> = {}): void {
  stepWorld(world, { moveX: 0, moveY: 0, special: undefined, ...input }, TICK);
}

function cheat(world: World, code: CheatCode): void {
  step(world, { cheat: code });
}

describe('cheat codes', () => {
  it('iddqd raises a shield that never runs out', () => {
    const world = freshWorld();
    cheat(world, 'iddqd');
    for (let tick = 0; tick < 60 * 30; tick += 1) {
      step(world);
    }
    expect(world.player.shieldTime).toBeGreaterThan(0);
  });

  it('marks the sortie as played with cheats', () => {
    const world = freshWorld();
    expect(world.stats.cheated).toBe(false);
    cheat(world, 'iddqd');
    expect(world.stats.cheated).toBe(true);
  });

  it('idkfa arms the ship with every weapon at its top level and fifty of each special', () => {
    const world = freshWorld();
    const before = world.loadout;
    cheat(world, 'idkfa');
    expect(world.loadout.arsenal).toEqual(
      FRONT_WEAPONS.map(kind => ({ kind, level: MAX_WEAPON_LEVEL }))
    );
    expect(activeWeapon(world).level).toBe(MAX_WEAPON_LEVEL);
    expect(world.loadout.missileDamage).toBeGreaterThan(before.missileDamage);
    expect(world.loadout.ringShots).toBeGreaterThan(before.ringShots);
    expect(world.loadout.shieldDuration).toBeGreaterThan(before.shieldDuration);
    expect(chargesLeft(world.player.charges.shield)).toBe(50);
    expect(chargesLeft(world.player.charges.missiles)).toBe(50);
    expect(chargesLeft(world.player.charges.ring)).toBe(50);
  });

  it('idkfa sets the bought charges aside: the fifty are spent, the bought ones never are', () => {
    const save = {
      ...NEW_PILOT,
      specials: { ...NEW_PILOT.specials, missiles: { power: 1, capacity: 3 } },
    };
    const world = createWorld(getLevel('S1-L1'), deriveLoadout(save));
    const before = { ...world.player.charges.missiles };
    cheat(world, 'idkfa');
    step(world, { special: 'missiles' });
    expect(world.player.charges.missiles).toEqual({ level: 49, bought: 0 });
    const next = createWorld(getLevel('S1-L1'), deriveLoadout(save));
    expect(next.player.charges.missiles).toEqual(before);
    expect(before.bought).toBe(3);
  });

  it('lasts one sortie: the next one starts from the hangar loadout', () => {
    const world = freshWorld();
    cheat(world, 'idkfa');
    cheat(world, 'iddqd');
    const next = freshWorld();
    expect(next.player.shieldTime).toBe(0);
    expect(next.loadout.arsenal).toHaveLength(1);
  });
});
