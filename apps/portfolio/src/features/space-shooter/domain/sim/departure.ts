import type { World } from './world';

const DEPARTURE_SPEED = 160;
/** Each unit the ship climbs adds this much speed, so it leaves with a growing rush. */
const DEPARTURE_GAIN = 2.2;
const HIDDEN_ABOVE_TOP = 60;

/** The level is done: the ship drops its specials, holds fire and stops taking orders. */
export function beginDeparture(world: World): void {
  const { player } = world;
  world.status = 'departing';
  player.shieldTime = 0;
}

/** Flies the ship forward until it is gone past the top of the window, which clears the level. */
export function stepDeparture(world: World, dt: number): void {
  const { player, level } = world;
  const climbed = level.view.height - player.y;
  player.y -= (DEPARTURE_SPEED + DEPARTURE_GAIN * climbed) * dt;
  player.targetX = player.x;
  player.targetY = player.y;
  if (player.y < -HIDDEN_ABOVE_TOP) {
    world.status = 'cleared';
  }
}
