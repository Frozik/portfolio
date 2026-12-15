import { clamp } from 'lodash-es';

import { fieldSpanAt } from '../level/track';
import type { MotionEnv } from './motion';
import type { World } from './world';

export function motionEnv(world: World): MotionEnv {
  const [left, right] = fieldSpanAt(world.level.field, world.scroll);
  return {
    playerX: world.player.x,
    playerY: world.player.y,
    fieldLeft: left,
    fieldWidth: right - left,
    viewHeight: world.level.view.height,
  };
}

/** The ship flies freely inside the window and pushes it once it comes this close to its edge. */
const EDGE_PUSH_SHARE = 0.1;

/** The window stays put until the ship pushes it at an edge, and never leaves the world. */
export function cameraFor(world: World): number {
  const [left, right] = fieldSpanAt(world.level.field, world.scroll);
  const { width } = world.level.view;
  const margin = width * EDGE_PUSH_SHARE;
  const { x } = world.player;
  const pushed = clamp(world.cameraX, x + margin - width, x - margin);
  return clamp(pushed, left, Math.max(left, right - width));
}

export function isOnScreenVertically(world: World, y: number, margin = 0): boolean {
  return y >= -margin && y <= world.level.view.height + margin;
}

/** Whether a point lies across the window: the field is wider, and a gun beside the window stays quiet. */
export function isInWindowHorizontally(world: World, x: number): boolean {
  return x >= world.cameraX && x <= world.cameraX + world.level.view.width;
}
