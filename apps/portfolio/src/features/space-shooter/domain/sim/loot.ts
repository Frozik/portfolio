import { isNil } from 'lodash-es';

import { DROP_TABLES, type DropTableId } from '../content/drop-tables';
import type { PickupId } from '../content/pickups';
import type { World } from './world';

const COIN_VALUES: readonly (readonly [PickupId, number])[] = [
  ['credit-gold', 25],
  ['credit-silver', 5],
  ['credit-bronze', 1],
];
const MAX_COINS = 8;
/** A boss's hoard: many small coins thrown wide, so there is something to sweep up. */
const HOARD = { maxCoins: 40, coinValue: 5, scatter: 150 } as const;
const SCATTER_SPEED = 60;
const PICKUP_RADIUS = 8;

export function creditValue(pickup: PickupId): number {
  return COIN_VALUES.find(([id]) => id === pickup)?.[1] ?? 0;
}

export function spawnPickup(
  world: World,
  pickup: PickupId,
  x: number,
  y: number,
  scatter: number = SCATTER_SPEED
): void {
  const angle = world.random.next() * 2 * Math.PI;
  world.pickups.push({
    pickup,
    x,
    y,
    radius: PICKUP_RADIUS,
    vx: Math.cos(angle) * scatter * world.random.next(),
    vy: Math.sin(angle) * scatter * world.random.next() - 20,
    age: 0,
    pulled: false,
    taken: false,
  });
}

function coinsFor(credits: number, limit = MAX_COINS): readonly PickupId[] {
  const coins: PickupId[] = [];
  let left = credits;
  for (const [id, value] of COIN_VALUES) {
    while (left >= value && coins.length < limit) {
      coins.push(id);
      left -= value;
    }
  }
  return coins;
}

function rollTable(world: World, table: DropTableId): PickupId | undefined {
  const entries = Object.entries(DROP_TABLES[table]) as [PickupId | 'nothing', number][];
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = world.random.next() * total;
  for (const [id, weight] of entries) {
    roll -= weight;
    if (roll <= 0) {
      return id === 'nothing' ? undefined : id;
    }
  }
  return undefined;
}

/** The charges of the specials; only tough enemies drop them, at the level's chance. */
export const SPECIAL_CHARGES: readonly PickupId[] = [
  'charge:shield',
  'charge:missiles',
  'charge:ring',
];
const TOUGH_TABLE: DropTableId = 'elite';

/**
 * Credits always fall as coins; the drop table adds a bonus on top; a tough enemy may add a
 * special charge; a carrier adds a power boost.
 */
export function dropLoot(
  world: World,
  x: number,
  y: number,
  credits: number,
  table: DropTableId,
  carrier: boolean
): void {
  for (const coin of coinsFor(credits)) {
    spawnPickup(world, coin, x, y);
  }
  const bonus = rollTable(world, table);
  if (!isNil(bonus)) {
    spawnPickup(world, bonus, x, y);
  }
  if (table === TOUGH_TABLE && world.random.next() < world.level.specialDropChance) {
    spawnPickup(world, world.random.pick(SPECIAL_CHARGES), x, y);
  }
  if (carrier) {
    spawnPickup(world, 'boost', x, y);
  }
}

/** A fallen boss's hoard: its credits as many silver coins flung wide, and a special charge. */
export function dropHoard(world: World, x: number, y: number, credits: number): void {
  const coins = Math.min(HOARD.maxCoins, Math.floor(credits / HOARD.coinValue));
  for (let index = 0; index < coins; index++) {
    spawnPickup(world, 'credit-silver', x, y, HOARD.scatter);
  }
  spawnPickup(world, world.random.pick(SPECIAL_CHARGES), x, y, HOARD.scatter);
}
