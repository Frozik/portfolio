import { afterEach, describe, expect, it } from 'vitest';

import { createSaveStorage } from './save-storage';

const STORAGE_KEY = 'space-shooter:save';

const olderSave = {
  credits: 750,
  weapons: { impulse: 4 },
  equipped: 'impulse',
  modules: { hull: 2, engine: 1, magnet: 0, generator: 3, barrier: 1 },
  specials: {
    shield: { power: 2, capacity: 2 },
    bomb: { power: 1, capacity: 3 },
    laser: { power: 2, capacity: 1 },
  },
  unlocked: ['S1-L1', 'S1-L2'],
  records: { 'S1-L1': { cleared: true, medals: ['kills-70', 'no-damage'] } },
};

describe('save storage', () => {
  afterEach(() => localStorage.removeItem(STORAGE_KEY));

  it('keeps an older pilot’s progress, carrying the bomb and laser over to missiles and ring', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(olderSave));
    const save = createSaveStorage().read();
    expect(save.credits).toBe(750);
    expect(save.unlocked).toEqual(['S1-L1', 'S1-L2']);
    expect(save.specials.missiles).toEqual({ power: 1, charges: 3 });
    expect(save.specials.ring).toEqual({ power: 2, charges: 1 });
  });

  it('turns an older capacity into as many bought charges, none for a special never bought', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...olderSave,
        specials: {
          shield: { power: 2, capacity: 2 },
          missiles: { power: 0, capacity: 1 },
          ring: { power: 1, charges: 0 },
        },
      })
    );
    const { specials } = createSaveStorage().read();
    expect(specials).toEqual({
      shield: { power: 2, charges: 2 },
      missiles: { power: 0, charges: 0 },
      ring: { power: 1, charges: 0 },
    });
  });

  it('drops medals the game no longer awards and keeps the rest', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(olderSave));
    expect(createSaveStorage().read().records['S1-L1']?.medals).toEqual(['no-damage']);
  });

  it('moves the Hive level’s progress from the sixth slot to the fourth', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...olderSave,
        unlocked: ['S1-L1', 'S1-L6'],
        records: { 'S1-L6': { cleared: true, medals: ['no-damage'] } },
      })
    );
    const save = createSaveStorage().read();
    expect(save.unlocked).toEqual(['S1-L1', 'S1-L4']);
    expect(save.records['S1-L4']?.cleared).toBe(true);
  });
});
