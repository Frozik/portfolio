import { isNil } from 'lodash-es';

import { collectTargets } from './targets';
import type { PlayerShot, World } from './world';

const MISSILE = {
  speed: 300,
  /** Radians per second a missile turns towards its target. */
  turnRate: 5,
  radius: 4,
  /** The missiles leave in a fan this wide, then find their targets. */
  spread: (100 * Math.PI) / 180,
} as const;
const RING = {
  speed: 320,
  radius: 4,
  damage: 6,
  /** Radians per second the ring turns around the ship as it spreads. */
  spin: 2,
} as const;
const LAUNCH_OFFSET = 10;

function shot(
  world: World,
  kind: PlayerShot['kind'],
  angle: number,
  speed: number,
  damage: number,
  radius: number,
  spin = 0
): PlayerShot {
  const { player } = world;
  return {
    kind,
    x: player.x + Math.sin(angle) * LAUNCH_OFFSET,
    y: player.y - Math.cos(angle) * LAUNCH_OFFSET,
    x0: player.x,
    vx: Math.sin(angle) * speed,
    vy: -Math.cos(angle) * speed,
    radius,
    damage,
    phase: 0,
    spin,
    age: 0,
    dead: false,
  };
}

/** Launches the level's count of homing missiles in a fan ahead of the ship. */
export function launchMissiles(world: World): void {
  const count = world.level.salvoMissiles;
  for (let index = 0; index < count; index++) {
    const share = count === 1 ? 0.5 : index / (count - 1);
    const angle = -MISSILE.spread / 2 + MISSILE.spread * share;
    world.playerShots.push(
      shot(world, 'missile', angle, MISSILE.speed, world.loadout.missileDamage, MISSILE.radius)
    );
  }
}

/**
 * Throws round shots out on every side of the ship, every other one turning the other way: two
 * even rings, one clockwise and one counterclockwise, that cross each other as they spread.
 */
export function launchRing(world: World): void {
  const count = world.loadout.ringShots;
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * Math.PI * 2;
    const spin = index % 2 === 0 ? RING.spin : -RING.spin;
    world.playerShots.push(shot(world, 'ring', angle, RING.speed, RING.damage, RING.radius, spin));
  }
}

/** Spreads every ring shot outward from the ship while turning it around the ship its own way. */
export function spinRing(world: World, dt: number): void {
  const { player } = world;
  for (const shot of world.playerShots) {
    if (shot.kind !== 'ring' || shot.dead) {
      continue;
    }
    const turn = shot.spin * dt;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const dx = shot.x - player.x;
    const dy = shot.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0) {
      continue;
    }
    const grown = (distance + RING.speed * dt) / distance;
    const nextX = player.x + (dx * cos - dy * sin) * grown;
    const nextY = player.y + (dx * sin + dy * cos) * grown;
    shot.vx = (nextX - shot.x) / dt;
    shot.vy = (nextY - shot.y) / dt;
  }
}

/** Turns every missile towards the nearest live enemy; with none left it flies straight on. */
export function steerMissiles(world: World, dt: number): void {
  const missiles = world.playerShots.filter(candidate => candidate.kind === 'missile');
  if (missiles.length === 0) {
    return;
  }
  const targets = collectTargets(world).filter(target => target.body.alive);
  for (const missile of missiles) {
    let nearest: { readonly x: number; readonly y: number } | undefined;
    let best = Number.POSITIVE_INFINITY;
    for (const { body } of targets) {
      const distance = Math.hypot(body.x - missile.x, body.y - missile.y);
      if (distance < best) {
        best = distance;
        nearest = body;
      }
    }
    if (isNil(nearest)) {
      continue;
    }
    const current = Math.atan2(missile.vx, missile.vy);
    const wanted = Math.atan2(nearest.x - missile.x, nearest.y - missile.y);
    const delta = Math.atan2(Math.sin(wanted - current), Math.cos(wanted - current));
    const turned =
      current + Math.max(-MISSILE.turnRate * dt, Math.min(MISSILE.turnRate * dt, delta));
    missile.vx = Math.sin(turned) * MISSILE.speed;
    missile.vy = Math.cos(turned) * MISSILE.speed;
  }
}
