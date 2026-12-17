import { assert } from '@frozik/utils/assert/assert';
import { isNil } from 'lodash-es';
import { describe, expect, it } from 'vitest';

import { NEW_PILOT, type SaveData } from '../domain/hangar/save-data';
import { chargesLeft, spendCharge } from '../domain/sim/charges';
import { SpaceShooterStore } from './SpaceShooterStore';

function storeWith(save: SaveData): {
  readonly store: SpaceShooterStore;
  readonly written: SaveData[];
} {
  const written: SaveData[] = [];
  const store = new SpaceShooterStore({ read: () => save, write: next => written.push(next) });
  return { store, written };
}

const pilot: SaveData = {
  ...NEW_PILOT,
  specials: { ...NEW_PILOT.specials, shield: { power: 1, charges: 2 } },
};

describe('the hangar after a sortie', () => {
  it('shows no shields once the sortie spent the level’s and the bought ones', () => {
    const hangar = storeWith(pilot);
    hangar.store.startLevel('S1-L1');
    const sortie = hangar.store.sortie;
    assert(!isNil(sortie));
    const pool = sortie.world.player.charges.shield;
    const carried = chargesLeft(pool);
    for (let spent = 0; spent < carried; spent++) {
      spendCharge(pool);
    }
    hangar.store.openHangar();
    expect(hangar.store.save.specials.shield.charges).toBe(0);
    expect(hangar.written.at(-1)?.specials.shield.charges).toBe(0);
  });

  it('keeps the bought shields a sortie did not touch', () => {
    const hangar = storeWith(pilot);
    hangar.store.startLevel('S1-L1');
    hangar.store.openMap();
    expect(hangar.store.save.specials.shield.charges).toBe(2);
  });
});
