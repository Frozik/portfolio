import { assert } from '@frozik/utils/assert/assert';
import { assertNever } from '@frozik/utils/assert/assertNever';
import { isNil } from 'lodash-es';

import { type FrontWeaponKind, MAX_WEAPON_LEVEL } from './front-weapons';
import { MAX_SPECIAL_POWER, type SpecialKind } from './loadout';
import type { ModuleKind, SaveData } from './save-data';

export type Purchase =
  | { readonly kind: 'weapon'; readonly weapon: FrontWeaponKind }
  | { readonly kind: 'weapon-level'; readonly weapon: FrontWeaponKind }
  | { readonly kind: 'module'; readonly module: ModuleKind }
  | { readonly kind: 'special'; readonly special: SpecialKind }
  | { readonly kind: 'special-power'; readonly special: SpecialKind }
  | { readonly kind: 'special-capacity'; readonly special: SpecialKind };

const WEAPON_PRICE: Readonly<Record<FrontWeaponKind, number>> = {
  impulse: 0,
  fan: 400,
  beam: 900,
  plasma: 1100,
  vortex: 1400,
};
const SPECIAL_PRICE: Readonly<Record<SpecialKind, number>> = {
  shield: 300,
  missiles: 600,
  ring: 900,
};
/**
 * A weapon level costs a share of what the weapon itself costs, growing with every level, so a
 * dearer gun is dearer to raise too. The starting Impulse is free, so it is valued as `starter`.
 */
const WEAPON_LEVEL = { share: 0.2, growth: 1.32, starter: 300 } as const;

const upgradeBase = (weapon: FrontWeaponKind): number =>
  Math.max(WEAPON_PRICE[weapon], WEAPON_LEVEL.starter) * WEAPON_LEVEL.share;
const MODULE_LEVEL = { base: 60, growth: 1.45, max: 8 } as const;
const SPECIAL_POWER = { share: 0.4, growth: 1.6, max: MAX_SPECIAL_POWER } as const;
const SPECIAL_CAPACITY = { base: 300, growth: 1.8, max: 4 } as const;

const geometric = (base: number, growth: number, step: number): number =>
  Math.round(base * growth ** step);

/** What the purchase costs now, or `undefined` when it is not on offer (already owned, maxed out). */
export function priceOf(save: SaveData, purchase: Purchase): number | undefined {
  switch (purchase.kind) {
    case 'weapon':
      return isNil(save.weapons[purchase.weapon]) ? WEAPON_PRICE[purchase.weapon] : undefined;
    case 'weapon-level': {
      const level = save.weapons[purchase.weapon];
      return isNil(level) || level >= MAX_WEAPON_LEVEL
        ? undefined
        : geometric(upgradeBase(purchase.weapon), WEAPON_LEVEL.growth, level - 1);
    }
    case 'module': {
      const level = save.modules[purchase.module];
      return level >= MODULE_LEVEL.max
        ? undefined
        : geometric(MODULE_LEVEL.base, MODULE_LEVEL.growth, level);
    }
    case 'special':
      return save.specials[purchase.special].power > 0
        ? undefined
        : SPECIAL_PRICE[purchase.special];
    case 'special-power': {
      const { power } = save.specials[purchase.special];
      if (power === 0 || power >= SPECIAL_POWER.max) {
        return undefined;
      }
      return geometric(
        SPECIAL_PRICE[purchase.special] * SPECIAL_POWER.share,
        SPECIAL_POWER.growth,
        power - 1
      );
    }
    case 'special-capacity': {
      const { power, capacity } = save.specials[purchase.special];
      if (power === 0 || capacity >= SPECIAL_CAPACITY.max) {
        return undefined;
      }
      return geometric(SPECIAL_CAPACITY.base, SPECIAL_CAPACITY.growth, capacity - 1);
    }
    default:
      return assertNever(purchase);
  }
}

export function canBuy(save: SaveData, purchase: Purchase): boolean {
  const price = priceOf(save, purchase);
  return !isNil(price) && price <= save.credits;
}

function granted(save: SaveData, purchase: Purchase): SaveData {
  switch (purchase.kind) {
    case 'weapon':
      return {
        ...save,
        weapons: { ...save.weapons, [purchase.weapon]: 1 },
        equipped: purchase.weapon,
      };
    case 'weapon-level':
      return {
        ...save,
        weapons: { ...save.weapons, [purchase.weapon]: (save.weapons[purchase.weapon] ?? 0) + 1 },
      };
    case 'module':
      return {
        ...save,
        modules: { ...save.modules, [purchase.module]: save.modules[purchase.module] + 1 },
      };
    case 'special':
    case 'special-power':
    case 'special-capacity': {
      const current = save.specials[purchase.special];
      const next =
        purchase.kind === 'special-capacity'
          ? { ...current, capacity: current.capacity + 1 }
          : { ...current, power: current.power + 1 };
      return { ...save, specials: { ...save.specials, [purchase.special]: next } };
    }
    default:
      return assertNever(purchase);
  }
}

export function buy(save: SaveData, purchase: Purchase): SaveData {
  const price = priceOf(save, purchase);
  assert(!isNil(price) && price <= save.credits, `cannot buy ${purchase.kind}`);
  return { ...granted(save, purchase), credits: save.credits - price };
}

export function equip(save: SaveData, weapon: FrontWeaponKind): SaveData {
  assert(!isNil(save.weapons[weapon]), `${weapon} is not owned`);
  return { ...save, equipped: weapon };
}
