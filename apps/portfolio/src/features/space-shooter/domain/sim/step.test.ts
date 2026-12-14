import { isNil } from 'lodash-es';
import { describe, expect, it } from 'vitest';

import { CAMPAIGN, getLevel } from '../campaign/campaign';
import { deriveLoadout } from '../hangar/derive-loadout';
import { NEW_PILOT } from '../hangar/save-data';
import { coreOf } from './boss';
import { createWorld } from './create-world';
import { damagePlayer } from './player';
import { isInFlight, stepWorld } from './step';
import { collectTargets, hurt } from './targets';
import type { PlayerInput, World } from './world';

const TICK = 1 / 60;
const idle: PlayerInput = { moveX: 0, moveY: 0, special: undefined };
const strongPilot = {
  ...NEW_PILOT,
  modules: { hull: 8, engine: 4, magnet: 4, barrier: 8 },
  weapons: { impulse: 11 },
};

function weave(tick: number): PlayerInput {
  return {
    moveX: Math.sin(tick / 40) * 4,
    moveY: Math.cos(tick / 90) * 1.5,
    special: tick % 600 === 0 ? 'shield' : undefined,
  };
}

function everythingFinite(world: World): boolean {
  const bodies = [
    world.player,
    ...world.air,
    ...world.enemyShots,
    ...world.playerShots,
    ...world.pickups,
    ...world.asteroids,
  ];
  return bodies.every(body => Number.isFinite(body.x) && Number.isFinite(body.y));
}

describe('a sortie', () => {
  it.each(CAMPAIGN.map(level => [level.id, level] as const))(
    'plays %s for its whole length without breaking',
    (_id, level) => {
      const world = createWorld(level, deriveLoadout(strongPilot));
      world.player.lives = 99;
      for (let tick = 0; tick < 60 * 260 && isInFlight(world); tick++) {
        stepWorld(world, weave(tick), TICK);
        expect(everythingFinite(world)).toBe(true);
      }
      expect(world.stats.enemiesTotal).toBeGreaterThan(10);
      expect(world.waves.size).toBeGreaterThan(3);
    }
  );

  it('holds the track while the boss lives and walks it through its phases', () => {
    const level = getLevel('S1-L4');
    const world = createWorld(level, deriveLoadout(strongPilot));
    world.player.lives = 99;
    world.scroll = level.boss?.at ?? 0;
    stepWorld(world, idle, TICK);
    const { boss } = world;
    expect(boss).toBeDefined();
    if (isNil(boss)) {
      return;
    }
    const core = coreOf(boss);
    if (isNil(core)) {
      return;
    }
    const held = world.scroll;
    core.hp = core.maxHp * 0.6;
    for (let tick = 0; tick < 30; tick++) {
      stepWorld(world, idle, TICK);
    }
    expect(world.scroll).toBe(held);
    expect(boss.phase).toBe(1);
    expect(world.air.some(unit => unit.look.startsWith('boss-part:'))).toBe(true);
    boss.invulnerable = 0;
    const target = collectTargets(world).find(candidate => candidate.body === core);
    if (isNil(target)) {
      return;
    }
    hurt(world, target, core.hp + 1, false);
    expect(boss.defeated).toBe(true);
    for (let tick = 0; tick < 60 * 40 && isInFlight(world); tick++) {
      stepWorld(world, idle, TICK);
    }
    expect(world.status).toBe('cleared');
  });
});

describe('the ship', () => {
  it('soaks damage in the barrier first, then the hull', () => {
    const world = createWorld(getLevel('S1-L1'), deriveLoadout(NEW_PILOT));
    const { barrier, hull } = world.player;
    damagePlayer(world, barrier + 10);
    expect(world.player.barrier).toBe(0);
    expect(world.player.hull).toBe(hull - 10);
    expect(world.stats.hullDamaged).toBe(true);
  });

  it('loses a life, respawns blinking under a shield, and fails the sortie on the last one', () => {
    const level = getLevel('S1-L1');
    const world = createWorld(level, deriveLoadout(NEW_PILOT));
    damagePlayer(world, 10_000);
    expect(world.player.lives).toBe(level.lives - 1);
    expect(world.player.invulnerable).toBe(level.respawnInvulnerability);
    expect(world.player.shieldTime).toBe(5);
    damagePlayer(world, 10_000);
    expect(world.player.lives).toBe(level.lives - 1);
    world.player.invulnerable = 0;
    world.player.shieldTime = 0;
    world.player.lives = 1;
    damagePlayer(world, 10_000);
    expect(world.status).toBe('failed');
  });
});
