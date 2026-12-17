import { describe, expect, it } from 'vitest';

import { deriveLoadout } from './derive-loadout';
import { NEW_PILOT } from './save-data';
import { buy, canBuy, equip, priceOf } from './shop';

const rich = { ...NEW_PILOT, credits: 100_000 };

describe('hangar shop', () => {
  it('sells a new weapon once and equips it', () => {
    const after = buy(rich, { kind: 'weapon', weapon: 'fan' });
    expect(after.weapons.fan).toBe(1);
    expect(after.equipped).toBe('fan');
    expect(after.credits).toBe(rich.credits - 400);
    expect(priceOf(after, { kind: 'weapon', weapon: 'fan' })).toBeUndefined();
  });

  it('raises the price of every next weapon level', () => {
    const first = priceOf(rich, { kind: 'weapon-level', weapon: 'impulse' }) ?? 0;
    const after = buy(rich, { kind: 'weapon-level', weapon: 'impulse' });
    expect(priceOf(after, { kind: 'weapon-level', weapon: 'impulse' })).toBeGreaterThan(first);
  });

  it('charges more to upgrade a dearer weapon', () => {
    const armed = { ...rich, weapons: { impulse: 3, fan: 3, vortex: 3 } };
    const impulse = priceOf(armed, { kind: 'weapon-level', weapon: 'impulse' }) ?? 0;
    const fan = priceOf(armed, { kind: 'weapon-level', weapon: 'fan' }) ?? 0;
    const vortex = priceOf(armed, { kind: 'weapon-level', weapon: 'vortex' }) ?? 0;
    expect(fan).toBeGreaterThan(impulse);
    expect(vortex).toBeGreaterThan(fan);
  });

  it('stops offering a module past its last level', () => {
    let save = rich;
    for (let level = 0; level < 8; level++) {
      save = buy(save, { kind: 'module', module: 'hull' });
    }
    expect(priceOf(save, { kind: 'module', module: 'hull' })).toBeUndefined();
  });

  it('refuses what the pilot cannot afford', () => {
    expect(canBuy(NEW_PILOT, { kind: 'special', special: 'missiles' })).toBe(false);
    expect(() => buy(NEW_PILOT, { kind: 'special', special: 'missiles' })).toThrow();
  });

  it('gives no missile charges until the missiles are bought', () => {
    expect(deriveLoadout(NEW_PILOT).charges.missiles).toBe(0);
    expect(
      deriveLoadout(buy(rich, { kind: 'special', special: 'missiles' })).charges.missiles
    ).toBe(1);
  });

  it('sells charges one at a time at the same price, up to what the hold takes', () => {
    const charge = { kind: 'special-charge', special: 'shield' } as const;
    const price = priceOf(rich, charge);
    let save = buy(rich, charge);
    expect(save.specials.shield.charges).toBe(NEW_PILOT.specials.shield.charges + 1);
    expect(priceOf(save, charge)).toBe(price);
    while (canBuy(save, charge)) {
      save = buy(save, charge);
    }
    expect(priceOf(save, charge)).toBeUndefined();
    expect(deriveLoadout(save).charges.shield).toBe(save.specials.shield.charges);
  });

  it('sells no charges for a special the pilot does not own', () => {
    expect(priceOf(rich, { kind: 'special-charge', special: 'ring' })).toBeUndefined();
  });

  it('turns modules into ship stats', () => {
    const tougher = buy(rich, { kind: 'module', module: 'hull' });
    expect(deriveLoadout(tougher).hull).toBeGreaterThan(deriveLoadout(rich).hull);
  });

  it('equips only owned weapons', () => {
    expect(() => equip(rich, 'beam')).toThrow();
  });
});
