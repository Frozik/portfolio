import { describe, expect, it } from 'vitest';

import { getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { createWorld } from './create-world';
import { movePlayerShots } from './player-weapons';
import type { PlayerShot, World } from './world';

const TICK = 1 / 60;
const TALL_SCREEN = { top: -120, bottom: 760 } as const;

function worldOnScreen(sight: World['sight']): World {
  const world = createWorld(getLevel('S1-L1'), deriveLoadout(NEW_PILOT));
  world.sight = sight;
  return world;
}

function fire(
  world: World,
  kind: PlayerShot['kind'],
  at: { readonly x: number; readonly y: number },
  velocity: { readonly vx: number; readonly vy: number }
): PlayerShot {
  const shot: PlayerShot = {
    kind,
    ...at,
    ...velocity,
    x0: at.x,
    phase: 0,
    spin: 0,
    radius: 3,
    damage: 1,
    age: 0,
    dead: false,
  };
  world.playerShots.push(shot);
  return shot;
}

function flyUntilGone(world: World, shot: PlayerShot): PlayerShot {
  for (let tick = 0; tick < 60 * 60 && !shot.dead; tick++) {
    movePlayerShots(world, TICK);
  }
  return shot;
}

describe('player shots', () => {
  it('fly up to the top of a screen taller than the window before they are forgotten', () => {
    const world = worldOnScreen(TALL_SCREEN);
    const shot = flyUntilGone(
      world,
      fire(world, 'impulse', { x: 270, y: 500 }, { vx: 0, vy: -560 })
    );
    expect(shot.y + shot.radius).toBeLessThan(TALL_SCREEN.top);
    expect(shot.y + shot.radius).toBeGreaterThan(TALL_SCREEN.top - 560 * TICK);
  });

  it('live as long as they are on screen, however slow', () => {
    const world = worldOnScreen(TALL_SCREEN);
    const shot = flyUntilGone(
      world,
      fire(world, 'plasma', { x: 270, y: 700 }, { vx: 0, vy: -100 })
    );
    expect(shot.age).toBeGreaterThan(8);
    expect(shot.y + shot.radius).toBeLessThan(TALL_SCREEN.top);
  });

  it('are forgotten below the bottom of the screen', () => {
    const world = worldOnScreen(TALL_SCREEN);
    const shot = flyUntilGone(world, fire(world, 'vortex', { x: 270, y: 600 }, { vx: 0, vy: 340 }));
    expect(shot.y - shot.radius).toBeGreaterThan(TALL_SCREEN.bottom);
  });

  it('are forgotten past the side of the field', () => {
    const world = worldOnScreen(TALL_SCREEN);
    const shot = flyUntilGone(world, fire(world, 'fan', { x: 500, y: 300 }, { vx: 400, vy: -50 }));
    expect(shot.x - shot.radius).toBeGreaterThan(world.level.field.width);
    expect(shot.y).toBeGreaterThan(0);
  });

  it('keep a missile that is out of sight but turning back', () => {
    const world = worldOnScreen(TALL_SCREEN);
    const missile = fire(world, 'missile', { x: 270, y: -130 }, { vx: 0, vy: 300 });
    movePlayerShots(world, TICK);
    expect(missile.dead).toBe(false);
  });

  it('forget a missile that is out of sight and flying away', () => {
    const world = worldOnScreen(TALL_SCREEN);
    const missile = fire(world, 'missile', { x: 270, y: -130 }, { vx: 0, vy: -300 });
    movePlayerShots(world, TICK);
    expect(missile.dead).toBe(true);
  });
});
