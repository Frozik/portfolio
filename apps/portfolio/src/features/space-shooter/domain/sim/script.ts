import { assertNever } from '@frozik/utils/assert/assertNever';
import { isNil } from 'lodash-es';

import type { LevelDefinition, Trigger, WaveDefinition } from '../level/level-definition';
import { fieldSpanAt, trackSpeedAt } from '../level/track';
import { createBoss } from './boss';
import { beginDeparture } from './departure';
import { isActiveOnNormal } from './difficulty';
import { spawnPickup } from './loot';
import { launchAirGroup } from './spawn-air';
import { createGroundUnit } from './spawn-ground';
import type { World } from './world';

const SPAWN_AHEAD = 40;

function advanceTrack(world: World, dt: number): void {
  const holding = world.bossArrived && !isNil(world.boss) && !world.boss.defeated;
  if (holding) {
    return;
  }
  world.scroll = Math.min(
    world.level.track.length,
    world.scroll + trackSpeedAt(world.level.track, world.scroll) * dt
  );
}

function spawnGround(world: World): void {
  world.level.ground.forEach((placement, index) => {
    if (world.spawnedGround.has(index) || !isActiveOnNormal(placement)) {
      return;
    }
    if (world.scroll + SPAWN_AHEAD < placement.at) {
      return;
    }
    world.spawnedGround.add(index);
    world.ground.push(createGroundUnit(world, placement, index));
  });
}

function spawnPlacedPickups(world: World): void {
  world.level.pickups.forEach((placement, index) => {
    if (
      world.spawnedPickups.has(index) ||
      !isActiveOnNormal(placement) ||
      world.scroll < placement.at
    ) {
      return;
    }
    world.spawnedPickups.add(index);
    spawnPickup(world, placement.pickup, placement.x, 0);
  });
}

function addAsteroid(world: World, x: number, radius: number, vx: number, vy: number): void {
  world.asteroids.push({
    x,
    y: -radius,
    radius,
    vx,
    vy,
    hp: Math.ceil(radius / 4),
    maxHp: Math.ceil(radius / 4),
    hitFlash: 0,
    alive: true,
    rotation: world.random.next() * Math.PI * 2,
    spin: (world.random.next() - 0.5) * 1.2,
    seed: world.random.int(0, 1_000_000),
  });
}

function spawnHazards(world: World): void {
  const { random } = world;
  world.level.hazards.forEach((hazard, index) => {
    if (hazard.kind === 'asteroid') {
      if (world.spawnedHazards.has(index) || world.scroll < hazard.at) {
        return;
      }
      world.spawnedHazards.add(index);
      addAsteroid(world, hazard.x, hazard.radius, hazard.velocity.x, hazard.velocity.y);
      return;
    }
    if (world.scroll < hazard.from || world.scroll > hazard.to) {
      return;
    }
    const next = world.nextFieldAsteroid.get(index) ?? hazard.from;
    if (world.scroll < next) {
      return;
    }
    world.nextFieldAsteroid.set(index, next + 1000 / hazard.density);
    const [left, right] = fieldSpanAt(world.level.field, world.scroll);
    const radius = hazard.radius[0] + random.next() * (hazard.radius[1] - hazard.radius[0]);
    const speed = hazard.drift[0] + random.next() * (hazard.drift[1] - hazard.drift[0]);
    const angle = (random.next() - 0.5) * Math.PI * 0.8;
    addAsteroid(
      world,
      left + random.next() * (right - left),
      radius,
      Math.sin(angle) * speed,
      Math.cos(angle) * speed * 0.5
    );
  });
}

function referenceState(
  world: World,
  id: string
): { spawned: boolean; cleared: boolean; gone: boolean } {
  const wave = world.waves.get(id);
  if (!isNil(wave)) {
    const settled = wave.pending === 0;
    return {
      spawned: true,
      cleared: settled && wave.units.every(unit => !unit.alive && !unit.gone),
      gone: settled && wave.units.every(unit => !unit.alive || unit.gone),
    };
  }
  const index = world.level.ground.findIndex(item => item.id === id);
  const departed = world.departedGround.get(index);
  if (!isNil(departed)) {
    return { spawned: true, cleared: departed, gone: true };
  }
  const unit = world.ground.find(candidate => candidate.index === index);
  if (isNil(unit)) {
    return { spawned: false, cleared: false, gone: false };
  }
  return { spawned: unit.y >= 0, cleared: !unit.alive, gone: !unit.alive || unit.gone };
}

function isTriggered(world: World, wave: WaveDefinition, trigger: Trigger): boolean {
  if ('at' in trigger) {
    return world.scroll >= trigger.at;
  }
  const latched = world.triggerReadyAt.get(wave.id);
  if (isNil(latched) && !referenceState(world, trigger.after)[trigger.when]) {
    return false;
  }
  const readyAt = latched ?? world.time;
  world.triggerReadyAt.set(wave.id, readyAt);
  return world.time >= readyAt + trigger.delay;
}

function launchWaves(world: World): void {
  for (const wave of world.level.waves) {
    if (
      world.waves.has(wave.id) ||
      !isActiveOnNormal(wave) ||
      !isTriggered(world, wave, wave.trigger)
    ) {
      continue;
    }
    const progress = { units: [] as World['air'], pending: wave.count };
    world.waves.set(wave.id, progress);
    launchAirGroup(
      world,
      {
        waveId: wave.id,
        enemy: wave.enemy,
        count: wave.count,
        formation: wave.formation,
        movement: wave.movement,
        weapons: wave.weapons,
        carriers: wave.carriers ?? [],
      },
      unit => {
        progress.units.push(unit);
        progress.pending -= 1;
      }
    );
  }
}

const GRANT_DROP_HEIGHT = 80;

function fireEvents(world: World, level: LevelDefinition): void {
  level.events.forEach((event, index) => {
    if (world.firedEvents.has(index) || world.scroll < event.at) {
      return;
    }
    world.firedEvents.add(index);
    switch (event.kind) {
      case 'hint':
        world.events.push({ kind: 'hint', hint: event.hint });
        break;
      case 'warning':
        world.events.push({ kind: 'warning' });
        break;
      case 'grant':
        spawnPickup(
          world,
          event.pickup,
          world.player.x,
          Math.max(0, world.player.y - GRANT_DROP_HEIGHT)
        );
        break;
      default:
        assertNever(event);
    }
  });
}

function runSchedule(world: World): void {
  const due = world.scheduled.filter(item => item.at <= world.time);
  if (due.length === 0) {
    return;
  }
  world.scheduled = world.scheduled.filter(item => item.at > world.time);
  for (const item of due) {
    item.spawn();
  }
}

function arriveBoss(world: World): void {
  const encounter = world.level.boss;
  if (isNil(encounter) || world.bossArrived || world.scroll < encounter.at) {
    return;
  }
  world.bossArrived = true;
  world.boss = createBoss(world, encounter);
}

/**
 * A level with a boss ends with it: the ship leaves once the outro after the boss fell is over.
 * A level without one ends at the end of its track.
 */
function finishIfDone(world: World): void {
  if (world.status !== 'playing') {
    return;
  }
  const encounter = world.level.boss;
  const done = isNil(encounter)
    ? world.scroll >= world.level.track.length
    : !isNil(world.bossDefeatedAt) && world.time - world.bossDefeatedAt >= encounter.outroSeconds;
  if (done) {
    beginDeparture(world);
  }
}

/** Runs the level script for one tick: the track, what it brings into view, waves, events, the boss. */
export function advanceScript(world: World, dt: number): void {
  advanceTrack(world, dt);
  spawnGround(world);
  spawnPlacedPickups(world);
  spawnHazards(world);
  launchWaves(world);
  fireEvents(world, world.level);
  runSchedule(world);
  arriveBoss(world);
  finishIfDone(world);
}
