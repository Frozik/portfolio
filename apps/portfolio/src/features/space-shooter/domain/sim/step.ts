import { stepAsteroids } from './asteroids';
import { stepBoss } from './boss';
import { stepPickups } from './collect';
import { resolveCombat } from './combat';
import { stepDeparture } from './departure';
import { stepPlayer } from './player';
import { movePlayerShots, stepPlayerWeapons } from './player-weapons';
import { repairAround } from './repair';
import { spinRing, steerMissiles } from './salvo';
import { stepScars } from './scars';
import { advanceScript } from './script';
import { stepAirUnits, stepGroundUnits } from './units';
import type { PlayerInput, World } from './world';

function sweep(world: World): void {
  world.playerShots = world.playerShots.filter(shot => !shot.dead);
  world.enemyShots = world.enemyShots.filter(shot => !shot.dead);
  world.air = world.air.filter(unit => unit.alive && !unit.gone);
  for (const unit of world.ground) {
    if (unit.gone) {
      world.departedGround.set(unit.index, !unit.alive);
    }
  }
  world.ground = world.ground.filter(unit => !unit.gone);
}

/** The sortie still runs: the ship is fighting or flying out of the window. */
export function isInFlight(world: World): boolean {
  return world.status === 'playing' || world.status === 'departing';
}

/** One fixed tick of the sortie. Events of the tick are left in `world.events` for sound and effects. */
export function stepWorld(world: World, input: PlayerInput, dt: number): void {
  world.events = [];
  if (!isInFlight(world)) {
    return;
  }
  world.time += dt;
  advanceScript(world, dt);
  if (world.status === 'departing') {
    stepDeparture(world, dt);
  } else {
    stepPlayer(world, input, dt);
    stepPlayerWeapons(world, dt);
  }
  steerMissiles(world, dt);
  spinRing(world, dt);
  movePlayerShots(world, dt);
  stepAirUnits(world, dt);
  repairAround(world, dt);
  stepGroundUnits(world, dt);
  stepBoss(world, dt);
  stepAsteroids(world, dt);
  resolveCombat(world, dt);
  stepScars(world, dt);
  stepPickups(world, dt);
  sweep(world);
}
