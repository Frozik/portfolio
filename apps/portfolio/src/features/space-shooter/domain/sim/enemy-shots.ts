import { isNil } from 'lodash-es';

import { type Element, shotTint } from '../content/elements';
import { PROJECTILES, type ProjectileId } from '../content/projectiles';
import type { ShotTuning } from '../content/weapon';
import { pullPlayer } from './gravity';
import type { EnemyBeam, EnemyShot, EnemyWave, World } from './world';

const OFFSCREEN_MARGIN = 40;

function steerHoming(
  shot: EnemyShot,
  homing: number,
  targetX: number,
  targetY: number,
  dt: number
): void {
  const speed = Math.hypot(shot.vx, shot.vy);
  const current = Math.atan2(shot.vx, shot.vy);
  const wanted = Math.atan2(targetX - shot.x, targetY - shot.y);
  const delta = Math.atan2(Math.sin(wanted - current), Math.cos(wanted - current));
  const turned = current + Math.max(-homing * dt, Math.min(homing * dt, delta));
  shot.vx = Math.sin(turned) * speed;
  shot.vy = Math.cos(turned) * speed;
}

/** How a gun's tuning sets a shot apart from the catalogue projectile. */
export interface ShotTraits {
  readonly damageScale: number;
  readonly speedScale: number;
  readonly homingSeconds: number;
  readonly element: Element | undefined;
}

/** The traits of shots from a gun with this tuning, in a level whose rockets home for `homing`. */
export function traitsOf(
  tuning: ShotTuning | undefined,
  homingSeconds: number,
  element: Element | undefined
): ShotTraits {
  return {
    element,
    damageScale: tuning?.damage ?? 1,
    speedScale: tuning?.speed ?? 1,
    homingSeconds: tuning?.homingSeconds ?? homingSeconds,
  };
}

/** A fresh enemy shot of `projectile` leaving (x, y) at `angle` (0 — straight down). */
export function createEnemyShot(
  projectile: ProjectileId,
  x: number,
  y: number,
  angle: number,
  traits: ShotTraits
): EnemyShot {
  const { radius } = PROJECTILES[projectile];
  const speed = PROJECTILES[projectile].speed * traits.speedScale;
  return {
    projectile,
    tint: shotTint(projectile, traits.element),
    element: traits.element,
    damageScale: traits.damageScale,
    homingSeconds: traits.homingSeconds,
    x,
    y,
    radius,
    vx: Math.sin(angle) * speed,
    vy: Math.cos(angle) * speed,
    age: 0,
    dead: false,
  };
}

const EMP_RING = { speed: 260, width: 10, damage: 4 } as const;

/** An EMP charge going off: a full ring that spreads fast and numbs what it sweeps over. */
function empRing(
  x: number,
  y: number,
  emp: { readonly radius: number; readonly stun: number }
): EnemyWave {
  return {
    x,
    y,
    radius: 0,
    speed: EMP_RING.speed,
    width: EMP_RING.width,
    angle: 0,
    arcHalf: Math.PI,
    damage: EMP_RING.damage,
    reach: emp.radius,
    stun: emp.stun,
    struck: false,
  };
}

/** The damage an enemy shot does on a hit. */
export const shotDamage = (shot: EnemyShot): number =>
  PROJECTILES[shot.projectile].damage * shot.damageScale;

/** A mine's ring keeps the tuning of the gun that laid it. */
function burstOf(
  shot: EnemyShot,
  burst: { readonly projectile: ProjectileId; readonly count: number }
): EnemyShot[] {
  const speedScale = Math.hypot(shot.vx, shot.vy) / PROJECTILES[shot.projectile].speed || 1;
  const traits = {
    damageScale: shot.damageScale,
    speedScale,
    homingSeconds: shot.homingSeconds,
    element: shot.element,
  };
  return Array.from({ length: burst.count }, (_, index) =>
    createEnemyShot(burst.projectile, shot.x, shot.y, (index / burst.count) * 2 * Math.PI, traits)
  );
}

/**
 * Flies enemy shots: rockets home in for their homing time and then fly straight on, mines
 * burst into rings when their fuse runs out.
 */
export function moveEnemyShots(world: World, dt: number): void {
  const { player, level } = world;
  const fresh: EnemyShot[] = [];
  for (const shot of world.enemyShots) {
    const behaviour = PROJECTILES[shot.projectile];
    shot.age += dt;
    if (!isNil(behaviour.homing) && shot.age < shot.homingSeconds) {
      steerHoming(shot, behaviour.homing, player.x, player.y, dt);
    }
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (!isNil(behaviour.pull)) {
      const distance = Math.hypot(player.x - shot.x, player.y - shot.y);
      const share = 1 - distance / behaviour.pull.radius;
      if (share > 0) {
        pullPlayer(world, shot.x, shot.y, behaviour.pull.strength * share, dt);
      }
    }
    if (behaviour.fuse && shot.age >= behaviour.fuse) {
      shot.dead = true;
      if (behaviour.burst) {
        fresh.push(...burstOf(shot, behaviour.burst));
      }
      if (behaviour.emp) {
        world.enemyWaves.push(empRing(shot.x, shot.y, behaviour.emp));
      }
      world.events.push({ kind: 'explosion', x: shot.x, y: shot.y, size: 'small' });
    }
    const outside =
      shot.y > level.view.height + OFFSCREEN_MARGIN ||
      shot.y < -OFFSCREEN_MARGIN * 3 ||
      Math.abs(shot.x - player.x) > level.field.width;
    if (outside) {
      shot.dead = true;
    }
  }
  world.enemyShots.push(...fresh);
}

/** How far a beam reaches from its gun: past any window. */
export const BEAM_REACH = 1200;

export function beamAngle(beam: EnemyBeam): number {
  const progress = Math.min(Math.max((beam.age - beam.telegraph) / beam.duration, 0), 1);
  return beam.angle + beam.sweep * (progress - 0.5);
}

export function isBeamLive(beam: EnemyBeam): boolean {
  return beam.age >= beam.telegraph && beam.age <= beam.telegraph + beam.duration;
}
