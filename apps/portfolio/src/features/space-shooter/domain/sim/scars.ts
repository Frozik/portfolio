import { isNil } from 'lodash-es';

import { ELEMENTS } from '../content/elements';
import { beamAngle, isBeamLive } from './enemy-shots';
import { chillPlayer, PLAYER_HIT_RADIUS } from './player';
import type { EnemyBeam, World } from './world';

export const SCAR_SECONDS = 4;
/** How often a burning beam drops a fresh line of marks, and how far apart they lie along it. */
const SCAR_INTERVAL = 0.15;
const SCAR_SPACING = 16;
export const SCAR_RADIUS = 10;
const MAX_SCARS = 1200;
/** Frost on the ground slows the ship for as long as it flies over it, and a little after. */
const FROST_CHILL_SECONDS = 0.35;

/** Lays marks along a live beam, in the element of the level; a beam in space leaves none. */
export function markScars(world: World, beam: EnemyBeam, dt: number): void {
  const kind = isNil(world.level.element) ? undefined : ELEMENTS[world.level.element].scar;
  if (isNil(kind) || !isBeamLive(beam)) {
    return;
  }
  beam.scarTimer -= dt;
  if (beam.scarTimer > 0) {
    return;
  }
  beam.scarTimer = SCAR_INTERVAL;
  const angle = beamAngle(beam);
  const dirX = Math.sin(angle);
  const dirY = Math.cos(angle);
  const { width } = world.level.field;
  const { height } = world.level.view;
  for (let along = SCAR_SPACING; ; along += SCAR_SPACING) {
    const x = beam.x + dirX * along;
    const y = beam.y + dirY * along;
    if (x < 0 || x > width || y < 0 || y > height) {
      break;
    }
    world.scars.push({ kind, x, y, at: world.scroll - y, age: 0 });
  }
  if (world.scars.length > MAX_SCARS) {
    world.scars.splice(0, world.scars.length - MAX_SCARS);
  }
}

/** Ages the marks, carries them down with the ground, and lets frost slow the ship flying over it. */
export function stepScars(world: World, dt: number): void {
  const { player } = world;
  for (const scar of world.scars) {
    scar.age += dt;
    scar.y = world.scroll - scar.at;
    if (
      scar.kind === 'frost' &&
      Math.hypot(scar.x - player.x, scar.y - player.y) < SCAR_RADIUS + PLAYER_HIT_RADIUS
    ) {
      chillPlayer(world, FROST_CHILL_SECONDS);
    }
  }
  world.scars = world.scars.filter(scar => scar.age < SCAR_SECONDS);
}
