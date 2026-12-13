import { clamp } from 'lodash-es';

import { fieldSpanAt } from '../level/track';
import { BOTTOM_MARGIN, SIDE_MARGIN, TOP_MARGIN } from './player-bounds';
import type { World } from './world';

/** Gravity drags the ship towards a point; the pilot can fly against it. */
export function pullPlayer(world: World, x: number, y: number, speed: number, dt: number): void {
  const { player, level } = world;
  const dx = x - player.x;
  const dy = y - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1 || speed <= 0) {
    return;
  }
  const step = Math.min(distance, speed * dt);
  const [left, right] = fieldSpanAt(level.field, world.scroll);
  const shiftX = (dx / distance) * step;
  const shiftY = (dy / distance) * step;
  player.x = clamp(player.x + shiftX, left + SIDE_MARGIN, right - SIDE_MARGIN);
  player.targetX = clamp(player.targetX + shiftX, left + SIDE_MARGIN, right - SIDE_MARGIN);
  player.y = clamp(player.y + shiftY, TOP_MARGIN, level.view.height - BOTTOM_MARGIN);
  player.targetY = clamp(player.targetY + shiftY, TOP_MARGIN, level.view.height - BOTTOM_MARGIN);
}
