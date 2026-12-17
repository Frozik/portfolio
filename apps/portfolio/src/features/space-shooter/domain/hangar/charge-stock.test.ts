import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { keepChargesLeft } from './charge-stock';
import { NEW_PILOT, type SaveData } from './save-data';

const stocked: SaveData = {
  ...NEW_PILOT,
  specials: {
    shield: { power: 2, charges: 3 },
    missiles: { power: 1, charges: 2 },
    ring: { power: 0, charges: 0 },
  },
};
const level = getLevel('S1-L1');
const spentAllShields = { cheated: false, chargesLeft: { shield: 0, missiles: 1, ring: 0 } };

describe('bought charges after a sortie', () => {
  it('are what the ship brought back, down to none', () => {
    const after = keepChargesLeft(stocked, level, spentAllShields);
    expect(after.specials.shield).toEqual({ power: 2, charges: 0 });
    expect(after.specials.missiles).toEqual({ power: 1, charges: 1 });
  });

  it('stay as they were after a cheated sortie', () => {
    expect(keepChargesLeft(stocked, level, { ...spentAllShields, cheated: true })).toBe(stocked);
  });

  it('stay as they were after a rehearsal', () => {
    expect(keepChargesLeft(stocked, { practice: true }, spentAllShields)).toBe(stocked);
  });
});
