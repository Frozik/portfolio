import { assertNever } from '@frozik/utils/assert/assertNever';
import { clamp, isNil } from 'lodash-es';

import type { SpecialKind } from '../hangar/loadout';
import { fieldSpanAt } from '../level/track';
import { chooseWeapon } from './arsenal';
import { spendCharge } from './charges';
import { applyCheat } from './cheats';
import { cameraFor } from './environment';
import { BOTTOM_MARGIN, SIDE_MARGIN, TOP_MARGIN } from './player-bounds';
import { launchMissiles, launchRing } from './salvo';
import type { PlayerInput, World } from './world';

/** How long the ship flashes after a hit; hit sounds and effects repeat no faster than this. */
const HIT_FLASH = 0.25;
/** Frost leaves the ship this share of its speed. */
const CHILLED_SPEED = 0.5;
const RESPAWN_HEIGHT_SHARE = 0.82;
const RESPAWN_SHIELD = 5;
export const PLAYER_HIT_RADIUS = 5;
export const SHIELD_RADIUS = 40;

function steer(world: World, input: PlayerInput, dt: number): void {
  const { player, level } = world;
  const [left, right] = fieldSpanAt(level.field, world.scroll);
  player.targetX = clamp(player.targetX + input.moveX, left + SIDE_MARGIN, right - SIDE_MARGIN);
  player.targetY = clamp(
    player.targetY + input.moveY,
    TOP_MARGIN,
    level.view.height - BOTTOM_MARGIN
  );
  const dx = player.targetX - player.x;
  const dy = player.targetY - player.y;
  const distance = Math.hypot(dx, dy);
  const reach = world.loadout.speed * (player.chilled > 0 ? CHILLED_SPEED : 1) * dt;
  if (distance <= reach) {
    player.x = player.targetX;
    player.y = player.targetY;
  } else {
    player.x += (dx / distance) * reach;
    player.y += (dy / distance) * reach;
  }
  player.x = clamp(player.x, left + SIDE_MARGIN, right - SIDE_MARGIN);
  world.cameraX = cameraFor(world);
}

function activate(world: World, special: SpecialKind): void {
  const { player, loadout } = world;
  if (special === 'shield' && player.shieldTime > 0) {
    return;
  }
  if (!spendCharge(player.charges[special])) {
    return;
  }
  switch (special) {
    case 'shield':
      player.shieldTime = loadout.shieldDuration;
      break;
    case 'missiles':
      launchMissiles(world);
      break;
    case 'ring':
      launchRing(world);
      break;
    default:
      assertNever(special);
  }
  world.events.push({ kind: 'special', special });
}

function tickSpecials(world: World, dt: number): void {
  const { player } = world;
  player.shieldTime = Math.max(0, player.shieldTime - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.hitFlash = Math.max(0, player.hitFlash - dt);
  player.magnetTime = Math.max(0, player.magnetTime - dt);
  player.boostTime = Math.max(0, player.boostTime - dt);
  if (player.boostTime <= 0) {
    player.boostLevels = 0;
    player.boostPeak = 0;
  }
}

const NUMB: PlayerInput = { moveX: 0, moveY: 0, special: undefined };

export function stepPlayer(world: World, input: PlayerInput, dt: number): void {
  const { player } = world;
  if (!isNil(input.cheat)) {
    applyCheat(world, input.cheat);
  }
  const numb = player.stunned > 0;
  player.stunned = Math.max(0, player.stunned - dt);
  player.chilled = Math.max(0, player.chilled - dt);
  const control = numb ? NUMB : input;
  if (!isNil(control.weapon)) {
    chooseWeapon(world, control.weapon);
  }
  steer(world, control, dt);
  tickSpecials(world, dt);
  if (!isNil(control.special)) {
    activate(world, control.special);
  }
}

/** Frost slows the ship for a while, unless the shield or a fresh respawn protects it. */
export function chillPlayer(world: World, seconds: number): void {
  if (isPlayerProtected(world) || seconds <= 0) {
    return;
  }
  world.player.chilled = Math.max(world.player.chilled, seconds);
}

/** An EMP numbs the controls for a moment, unless the shield or a fresh respawn protects the ship. */
export function stunPlayer(world: World, seconds: number): void {
  if (isPlayerProtected(world) || seconds <= 0) {
    return;
  }
  world.player.stunned = Math.max(world.player.stunned, seconds);
  world.events.push({ kind: 'stunned' });
}

function isPlayerProtected(world: World): boolean {
  return world.player.invulnerable > 0 || world.player.shieldTime > 0;
}

function loseLife(world: World): void {
  const { player, loadout, level } = world;
  world.events.push(
    { kind: 'explosion', x: player.x, y: player.y, size: 'large' },
    { kind: 'life-lost' }
  );
  player.lives -= 1;
  if (player.lives <= 0) {
    world.status = 'failed';
    return;
  }
  player.hull = loadout.hull;
  player.barrier = loadout.barrier;
  player.invulnerable = level.respawnInvulnerability;
  player.shieldTime = Math.max(player.shieldTime, RESPAWN_SHIELD);
  player.boostLevels = 0;
  player.boostTime = 0;
  player.boostPeak = 0;
  player.y = level.view.height * RESPAWN_HEIGHT_SHARE;
  player.targetX = player.x;
  player.targetY = player.y;
}

/**
 * Damage goes to the barrier first, the rest to the hull.
 * Answers whether the hit landed — it does not while the ship is protected.
 */
export function damagePlayer(world: World, amount: number): boolean {
  const { player } = world;
  if (isPlayerProtected(world) || world.status !== 'playing') {
    return false;
  }
  const absorbed = Math.min(player.barrier, amount);
  player.barrier -= absorbed;
  const rest = amount - absorbed;
  if (player.hitFlash <= 0) {
    world.events.push({ kind: 'player-hit', barrier: rest <= 0 });
  }
  player.hitFlash = HIT_FLASH;
  if (rest <= 0) {
    return true;
  }
  player.hull -= rest;
  world.stats.hullDamaged = true;
  if (player.hull <= 0) {
    loseLife(world);
  }
  return true;
}
