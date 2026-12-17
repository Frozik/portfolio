import { assertNever } from '@frozik/utils/assert/assertNever';

import { type FrontWeaponKind, IMPULSE_DAMAGE, MAX_WEAPON_LEVEL } from '../hangar/front-weapons';
import { fieldSpanAt } from '../level/track';
import type { PlayerShot, Sight, World } from './world';

interface Volley {
  readonly interval: number;
  readonly shots: readonly { readonly dx: number; readonly angle: number }[];
  readonly speed: number;
  readonly damage: number;
  readonly radius: number;
}

const DEGREE = Math.PI / 180;
const MUZZLE_Y = 24;

function barrels(level: number): number {
  if (level >= 8) {
    return 4;
  }
  if (level >= 5) {
    return 3;
  }
  if (level >= 3) {
    return 2;
  }
  return 1;
}

function volleyOf(kind: Exclude<FrontWeaponKind, 'beam'>, level: number): Volley {
  switch (kind) {
    case 'impulse': {
      const count = barrels(level);
      const shots = Array.from({ length: count }, (_, index) => ({
        dx: (index - (count - 1) / 2) * 7,
        angle: 0,
      }));
      const sides =
        level >= MAX_WEAPON_LEVEL
          ? [
              { dx: -12, angle: -5 * DEGREE },
              { dx: 12, angle: 5 * DEGREE },
            ]
          : [];
      return {
        interval: 0.09,
        shots: [...shots, ...sides],
        speed: 560,
        damage: IMPULSE_DAMAGE,
        radius: 3,
      };
    }
    case 'fan': {
      const count = Math.min(9, 3 + Math.floor((level - 1) * 0.6));
      const arc = (30 + (level - 1) * 4) * DEGREE;
      const shots = Array.from({ length: count }, (_, index) => ({
        dx: 0,
        angle: -arc / 2 + (arc * index) / (count - 1),
      }));
      return { interval: 0.16, shots, speed: 460, damage: 0.8, radius: 3 };
    }
    case 'plasma': {
      const count = level >= 8 ? 3 : level >= 5 ? 2 : 1;
      const shots = Array.from({ length: count }, (_, index) => ({
        dx: (index - (count - 1) / 2) * 16,
        angle: 0,
      }));
      return {
        interval: 0.5 - level * 0.012,
        shots,
        speed: 240,
        damage: 4 + level * 0.4,
        radius: 6 + level * 0.3,
      };
    }
    case 'vortex': {
      const arms = level >= 8 ? 4 : level >= 4 ? 3 : 2;
      const shots = Array.from({ length: arms }, (_, index) => ({
        dx: 0,
        angle: (index * 2 * Math.PI) / arms,
      }));
      return { interval: 0.06, shots, speed: 340, damage: 0.7, radius: 3.5 };
    }
    default:
      return assertNever(kind);
  }
}

export function activeWeapon(world: World): {
  readonly kind: FrontWeaponKind;
  readonly level: number;
} {
  const { loadout, player } = world;
  const owned = loadout.arsenal.find(weapon => weapon.kind === player.weapon) ?? loadout.front;
  return {
    kind: owned.kind,
    level: Math.min(MAX_WEAPON_LEVEL, owned.level + player.boostLevels),
  };
}

export function beamWidth(level: number): number {
  return 4 + level * 1.1;
}

export function beamDamagePerSecond(level: number): number {
  return 9 + level * 1.6;
}

/** Whether the front beam fires this tick: it burns for as long as the ship flies. */
export function isBeamFiring(world: World): boolean {
  return activeWeapon(world).kind === 'beam' && world.status === 'playing';
}

export function stepPlayerWeapons(world: World, dt: number): void {
  const { player } = world;
  const { kind, level } = activeWeapon(world);
  if (kind === 'beam') {
    return;
  }
  player.fireCooldown -= dt;
  if (player.fireCooldown > 0) {
    return;
  }
  const volley = volleyOf(kind, level);
  player.fireCooldown += volley.interval;
  for (const [index, shot] of volley.shots.entries()) {
    const angle = kind === 'vortex' ? 0 : shot.angle;
    world.playerShots.push({
      kind,
      x: player.x + shot.dx,
      y: player.y - MUZZLE_Y,
      x0: player.x + shot.dx,
      phase: kind === 'vortex' ? shot.angle + index : 0,
      spin: 0,
      vx: Math.sin(angle) * volley.speed,
      vy: -Math.cos(angle) * volley.speed,
      damage: volley.damage,
      radius: volley.radius,
      age: 0,
      dead: false,
    });
  }
  world.events.push({ kind: 'player-fire' });
}

const VORTEX_SWING = 12;
const VORTEX_FREQUENCY = 14;

interface ShotArea extends Sight {
  readonly left: number;
  readonly right: number;
}

/** Homing shots may swing out of sight and come back, so they go only once they are heading away. */
function hasLeft(shot: PlayerShot, area: ShotArea): boolean {
  const isHoming = shot.kind === 'missile';
  const isGoneOut = (isOut: boolean, isHeadingOut: boolean): boolean =>
    isOut && (!isHoming || isHeadingOut);
  return (
    isGoneOut(shot.y + shot.radius < area.top, shot.vy < 0) ||
    isGoneOut(shot.y - shot.radius > area.bottom, shot.vy > 0) ||
    isGoneOut(shot.x + shot.radius < area.left, shot.vx < 0) ||
    isGoneOut(shot.x - shot.radius > area.right, shot.vx > 0)
  );
}

export function movePlayerShots(world: World, dt: number): void {
  const [left, right] = fieldSpanAt(world.level.field, world.scroll);
  const area = { ...world.sight, left, right };
  for (const shot of world.playerShots) {
    shot.age += dt;
    shot.y += shot.vy * dt;
    shot.x =
      shot.kind === 'vortex'
        ? shot.x0 + Math.sin(shot.age * VORTEX_FREQUENCY + shot.phase) * VORTEX_SWING
        : shot.x + shot.vx * dt;
    if (hasLeft(shot, area)) {
      shot.dead = true;
    }
  }
}
