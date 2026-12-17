import { mapValues } from 'lodash-es';

import type { SpecialKind } from '../hangar/loadout';

/**
 * The charges of one special in flight: what the level hands out (and pickups add to) and what
 * the pilot bought in the hangar. The level's are spent first.
 */
export interface ChargePool {
  level: number;
  bought: number;
}

export const chargesLeft = (pool: ChargePool): number => pool.level + pool.bought;

/** Spends one charge, the level's first; answers whether there was one. */
export function spendCharge(pool: ChargePool): boolean {
  if (pool.level > 0) {
    pool.level -= 1;
    return true;
  }
  if (pool.bought > 0) {
    pool.bought -= 1;
    return true;
  }
  return false;
}

export const boughtChargesLeft = (
  charges: Readonly<Record<SpecialKind, ChargePool>>
): Readonly<Record<SpecialKind, number>> => mapValues(charges, pool => pool.bought);
