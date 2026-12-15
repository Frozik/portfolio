import { LINE_FIREPOWER, worldEmitter } from './emitter';
import { stepWeapon } from './enemy-fire';
import { isInWindowHorizontally, isOnScreenVertically, motionEnv } from './environment';
import type { AirUnit, World } from './world';

const GROUND_FIRE_FLOOR = 0.85;
const RESCUE_RADIUS = 28;
export const RESCUE_SECONDS = 0.8;
const RESCUE_CREDITS = 10;
const LEAVE_MARGIN = 60;

/** A hiding ship takes the ground's colours slowly while it keeps still, and shows at once when it moves. */
const HIDING = { revealingSpeed: 60, fadeIn: 1.2, fadeOut: 6 } as const;

function blendIn(unit: AirUnit, speed: number, dt: number): void {
  const target = Math.max(0, 1 - speed / HIDING.revealingSpeed);
  const rate = target > unit.camouflage ? HIDING.fadeIn : HIDING.fadeOut;
  unit.camouflage += (target - unit.camouflage) * Math.min(1, dt * rate);
}

export function stepAirUnits(world: World, dt: number): void {
  const env = motionEnv(world);
  const target = { targetX: world.player.x, targetY: world.player.y };
  for (const unit of world.air) {
    if (!unit.alive || unit.gone) {
      continue;
    }
    unit.hitFlash = Math.max(0, unit.hitFlash - dt);
    const fromX = unit.x;
    const fromY = unit.y;
    if (unit.motion.step(unit, dt, env) === 'gone') {
      unit.gone = true;
      continue;
    }
    if (unit.hides) {
      blendIn(unit, Math.hypot(unit.x - fromX, unit.y - fromY) / dt, dt);
    }
    if (unit.y < 0 || !isInWindowHorizontally(world, unit.x)) {
      continue;
    }
    const emitter = worldEmitter(
      world,
      { owner: { kind: 'unit', id: unit.id }, x: unit.x, y: unit.y },
      unit.firepower
    );
    for (const weapon of unit.weapons) {
      stepWeapon(weapon, dt, { x: unit.x, y: unit.y, ...target }, emitter);
    }
  }
}

function tickRescue(world: World, unit: World['ground'][number], dt: number): void {
  if (unit.placement.kind !== 'rescue-pod' || unit.rescued) {
    return;
  }
  const near = Math.hypot(world.player.x - unit.x, world.player.y - unit.y) < RESCUE_RADIUS;
  unit.rescueProgress = near ? unit.rescueProgress + dt : Math.max(0, unit.rescueProgress - dt);
  if (unit.rescueProgress < RESCUE_SECONDS) {
    return;
  }
  unit.rescued = true;
  world.stats.podsRescued += 1;
  world.stats.credits += RESCUE_CREDITS * unit.placement.people;
  world.events.push({ kind: 'rescue', x: unit.x, y: unit.y });
}

export function stepGroundUnits(world: World, dt: number): void {
  const target = { targetX: world.player.x, targetY: world.player.y };
  for (const unit of world.ground) {
    unit.y = world.scroll - unit.placement.at;
    unit.hitFlash = Math.max(0, unit.hitFlash - dt);
    if (unit.y > world.level.view.height + LEAVE_MARGIN) {
      unit.gone = true;
    }
    if (!unit.alive || unit.gone) {
      continue;
    }
    tickRescue(world, unit, dt);
    if (unit.weapons.length === 0) {
      continue;
    }
    unit.aim = Math.atan2(world.player.x - unit.x, world.player.y - unit.y);
    if (
      !isOnScreenVertically(world, unit.y) ||
      !isInWindowHorizontally(world, unit.x) ||
      unit.y > world.level.view.height * GROUND_FIRE_FLOOR
    ) {
      continue;
    }
    const emitter = worldEmitter(
      world,
      { owner: { kind: 'unit', id: unit.id }, x: unit.x, y: unit.y },
      LINE_FIREPOWER
    );
    for (const weapon of unit.weapons) {
      stepWeapon(weapon, dt, { x: unit.x, y: unit.y, ...target }, emitter);
    }
  }
}
