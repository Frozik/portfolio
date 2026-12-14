import { assertNever } from '@frozik/utils/assert/assertNever';

import type { PickupId } from '../content/pickups';
import type { SpecialKind } from '../hangar/loadout';
import { creditValue } from './loot';
import type { Pickup, World } from './world';

/** Weapon levels a stack of boosts may add on top of the bought ones. */
export const MAX_BOOST = 3;
/** Seconds one boost adds to the time left. */
export const BOOST_SECONDS = 15;
/** Share of the barrier a barrier cell restores; nothing a pilot picks up repairs the hull. */
export const BARRIER_CELL_SHARE = 0.5;
const EXTRA_CHARGES = 2;
const MAGNET_SECONDS = 10;
const MAGNET_BOOST = 3;
const PULL_ACCELERATION = 1400;
const COLLECT_RADIUS = 16;
const FALL_SPEED = 45;
const PICKUP_LIFETIME = 14;
const FRAGMENT_CREDITS = 25;
/** What a pickup pays when it has nothing left to give: a full barrier, a full pool, a maxed boost. */
export const SURPLUS_CREDITS = 10;

/** Answers whether the boost had a level left to add; its time is added either way. */
function takeBoost(world: World): boolean {
  const { player } = world;
  const added = player.boostLevels < MAX_BOOST;
  player.boostLevels = Math.min(MAX_BOOST, player.boostLevels + 1);
  player.boostTime += BOOST_SECONDS;
  player.boostPeak = Math.max(player.boostPeak, player.boostTime);
  return added;
}

/** A picked-up charge joins the level's pool, up to a few more than the level handed out. */
function addCharge(world: World, special: SpecialKind): boolean {
  const pool = world.player.charges[special];
  const cap = world.level.specialCharges[special] + EXTRA_CHARGES;
  if (pool.level >= cap) {
    return false;
  }
  pool.level += 1;
  return true;
}

function restoreBarrier(world: World): boolean {
  const { player, loadout } = world;
  if (player.barrier >= loadout.barrier) {
    return false;
  }
  player.barrier = Math.min(loadout.barrier, player.barrier + loadout.barrier * BARRIER_CELL_SHARE);
  return true;
}

function paySurplus(world: World, used: boolean): void {
  if (!used) {
    world.stats.credits += SURPLUS_CREDITS;
  }
}

function apply(world: World, pickup: PickupId): void {
  switch (pickup) {
    case 'credit-bronze':
    case 'credit-silver':
    case 'credit-gold':
      world.stats.credits += creditValue(pickup);
      break;
    case 'barrier-cell':
      paySurplus(world, restoreBarrier(world));
      break;
    case 'charge:shield':
      paySurplus(world, addCharge(world, 'shield'));
      break;
    case 'charge:missiles':
      paySurplus(world, addCharge(world, 'missiles'));
      break;
    case 'charge:ring':
      paySurplus(world, addCharge(world, 'ring'));
      break;
    case 'magnet':
      world.player.magnetTime = MAGNET_SECONDS;
      break;
    case 'tech-fragment':
    case 'blueprint':
      world.stats.credits += FRAGMENT_CREDITS;
      break;
    case 'boost':
      paySurplus(world, takeBoost(world));
      break;
    default:
      assertNever(pickup);
  }
}

function drift(world: World, item: Pickup, dt: number): void {
  const { player, loadout } = world;
  const dx = player.x - item.x;
  const dy = player.y - item.y;
  const distance = Math.hypot(dx, dy) || 1;
  const radius = loadout.magnetRadius * (player.magnetTime > 0 ? MAGNET_BOOST : 1);
  if (distance < radius) {
    item.pulled = true;
  }
  if (item.pulled) {
    item.vx = item.vx * 0.9 + (dx / distance) * PULL_ACCELERATION * dt;
    item.vy = item.vy * 0.9 + (dy / distance) * PULL_ACCELERATION * dt;
  } else {
    item.vx *= 0.96;
    item.vy += (FALL_SPEED - item.vy) * dt;
  }
  item.x += item.vx * dt;
  item.y += item.vy * dt;
}

/** Pickups fall, the magnet pulls them in, and touching one applies it. */
export function stepPickups(world: World, dt: number): void {
  for (const item of world.pickups) {
    item.age += dt;
    drift(world, item, dt);
    if (Math.hypot(world.player.x - item.x, world.player.y - item.y) < COLLECT_RADIUS) {
      item.taken = true;
      apply(world, item.pickup);
      world.events.push({ kind: 'pickup', pickup: item.pickup, x: item.x, y: item.y });
    }
  }
  world.pickups = world.pickups.filter(
    item =>
      !item.taken && item.age < PICKUP_LIFETIME && item.y < world.level.view.height + COLLECT_RADIUS
  );
}
