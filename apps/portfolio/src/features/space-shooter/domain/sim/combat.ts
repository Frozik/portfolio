import { isNil } from 'lodash-es';

import { bodyOf } from '../content/projectile-body';
import { PROJECTILES } from '../content/projectiles';
import type { Point } from '../geometry/capsule-polygon';

import { mountOf } from './beam-mounts';
import { BEAM_REACH, beamAngle, isBeamLive, moveEnemyShots, shotDamage } from './enemy-shots';
import { resolveEnemyWaves } from './enemy-waves';
import { chillPlayer, damagePlayer, SHIELD_RADIUS, stunPlayer } from './player';
import { shotHitsHull, touchesHull } from './player-hull';
import { activeWeapon, beamDamagePerSecond, beamWidth, isBeamFiring } from './player-weapons';
import { markScars } from './scars';
import { collectTargets, hurt, type Target } from './targets';
import type { World } from './world';

const PLASMA_SPLASH = { base: 14, perLevel: 2.5 } as const;
/** While a ship and an enemy overlap, both wear down every second they touch. */
const RAM_DAMAGE_PER_SECOND = { player: 40, enemy: 10 } as const;

function touches(target: Target, x: number, y: number, radius: number): boolean {
  return Math.hypot(target.body.x - x, target.body.y - y) < target.body.radius + radius;
}

function resolvePlayerShots(world: World, targets: readonly Target[]): void {
  const { level } = activeWeapon(world);
  for (const shot of world.playerShots) {
    if (shot.dead) {
      continue;
    }
    const hit = targets.find(
      target => target.body.alive && touches(target, shot.x, shot.y, shot.radius)
    );
    if (!hit) {
      continue;
    }
    shot.dead = true;
    hurt(world, hit, shot.damage, shot.y > hit.body.y - hit.body.radius);
    if (shot.kind === 'missile') {
      world.events.push({ kind: 'explosion', x: shot.x, y: shot.y, size: 'small' });
    }
    if (shot.kind !== 'plasma') {
      continue;
    }
    const splash = PLASMA_SPLASH.base + PLASMA_SPLASH.perLevel * level;
    for (const other of targets) {
      if (other !== hit && touches(other, shot.x, shot.y, splash)) {
        hurt(world, other, shot.damage / 2, false);
      }
    }
    world.events.push({ kind: 'explosion', x: shot.x, y: shot.y, size: 'small' });
  }
}

/** Ring shots wipe out the enemy shots they pass through and fly on. */
function clearShotsByRing(world: World): void {
  for (const ring of world.playerShots) {
    if (ring.dead || ring.kind !== 'ring') {
      continue;
    }
    for (const shot of world.enemyShots) {
      if (!shot.dead && Math.hypot(shot.x - ring.x, shot.y - ring.y) < shot.radius + ring.radius) {
        shot.dead = true;
        world.events.push({ kind: 'hit', x: shot.x, y: shot.y });
      }
    }
  }
}

function sweepColumn(
  world: World,
  targets: readonly Target[],
  width: number,
  damagePerSecond: number,
  dt: number
): void {
  const { player } = world;
  for (const target of targets) {
    if (
      target.body.y > player.y ||
      Math.abs(target.body.x - player.x) > width / 2 + target.body.radius
    ) {
      continue;
    }
    hurt(world, target, damagePerSecond * dt, true);
  }
}

function resolveEnemyShots(world: World): void {
  const { player } = world;
  for (const shot of world.enemyShots) {
    if (shot.dead) {
      continue;
    }
    const dx = shot.x - player.x;
    const dy = shot.y - player.y;
    if (player.shieldTime > 0 && Math.hypot(dx, dy) < SHIELD_RADIUS + shot.radius) {
      shot.dead = true;
      world.events.push({ kind: 'hit', x: shot.x, y: shot.y });
    } else if (shotHitsHull(dx, dy, shot.vx, shot.vy, bodyOf(PROJECTILES[shot.projectile]))) {
      shot.dead = true;
      const behaviour = PROJECTILES[shot.projectile];
      stunPlayer(world, behaviour.emp?.stun ?? 0);
      chillPlayer(world, behaviour.chill ?? 0);
      damagePlayer(world, shotDamage(shot));
    }
  }
}

/** A beam leaves the muzzle of the gun that fires it wherever the gun moves, and dies with it. */
function attachBeams(world: World): void {
  world.enemyBeams = world.enemyBeams.filter(beam => {
    const mount = mountOf(world, beam.owner);
    if (isNil(mount)) {
      return false;
    }
    beam.x = mount.x + beam.muzzleX;
    beam.y = mount.y + beam.muzzleY;
    return true;
  });
}

function resolveEnemyBeams(world: World, dt: number): void {
  const { player } = world;
  attachBeams(world);
  for (const beam of world.enemyBeams) {
    beam.age += dt;
    markScars(world, beam, dt);
    if (!isBeamLive(beam)) {
      continue;
    }
    const angle = beamAngle(beam);
    const dirX = Math.sin(angle);
    const dirY = Math.cos(angle);
    const startX = beam.x - player.x;
    const startY = beam.y - player.y;
    const crossesHull = touchesHull({
      a: [startX, startY],
      b: [startX + dirX * BEAM_REACH, startY + dirY * BEAM_REACH],
      radius: beam.width / 2,
    });
    if (crossesHull) {
      damagePlayer(world, beam.damagePerSecond * dt);
    }
  }
  world.enemyBeams = world.enemyBeams.filter(beam => beam.age <= beam.telegraph + beam.duration);
}

function resolveRams(world: World, targets: readonly Target[], dt: number): void {
  const { player } = world;
  for (const target of targets) {
    const isGround = world.ground.some(unit => unit === target.body);
    const centre: Point = [target.body.x - player.x, target.body.y - player.y];
    if (isGround || !touchesHull({ a: centre, b: centre, radius: target.body.radius })) {
      continue;
    }
    damagePlayer(world, RAM_DAMAGE_PER_SECOND.player * dt);
    hurt(world, target, RAM_DAMAGE_PER_SECOND.enemy * dt, false);
  }
}

export function resolveCombat(world: World, dt: number): void {
  const targets = collectTargets(world);
  resolvePlayerShots(world, targets);
  if (isBeamFiring(world)) {
    const { level } = activeWeapon(world);
    sweepColumn(world, targets, beamWidth(level), beamDamagePerSecond(level), dt);
  }
  moveEnemyShots(world, dt);
  clearShotsByRing(world);
  resolveEnemyShots(world);
  resolveEnemyBeams(world, dt);
  resolveEnemyWaves(world, dt);
  resolveRams(world, targets, dt);
}
