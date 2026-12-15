import { isNil } from 'lodash-es';

import { ENEMIES, isEnemyId } from '../content/enemies';
import { STRUCTURES } from '../content/structures';
import { TURRETS } from '../content/turrets';
import { shieldShare, coreOf, isBossVisible, isPartPresent, isPartVulnerable } from './boss';
import { isOnScreenVertically } from './environment';
import { dropHoard, dropLoot, spawnPickup } from './loot';
import { scatterAirUnits } from './spawn-air';
import type { BossPartState, Hittable, World } from './world';

/** Anything the player's weapons can hurt, with what happens when it dies. */
export interface Target {
  readonly body: Hittable;
  readonly vulnerable: boolean;
  readonly frontArmor: number;
  readonly kill: () => void;
  /** It takes hits without wearing down itself, like a boss's hull. */
  readonly sturdy?: boolean;
  /** The share of a hit that comes through, like an armoured boss core's. */
  readonly damageShare?: number;
  /** Where the damage dealt to it also goes, like a boss part's into the boss's health. */
  readonly share?: (dealt: number) => void;
}

const HIT_FLASH = 0.08;
const ON_SCREEN_MARGIN = 20;

function killBoss(world: World): void {
  const { boss } = world;
  if (isNil(boss) || boss.defeated) {
    return;
  }
  boss.defeated = true;
  world.bossDefeatedAt = world.time;
  const core = coreOf(boss);
  if (!isNil(core)) {
    dropHoard(world, core.x, core.y, boss.spec.hoard);
  }
  for (const part of boss.parts) {
    if (isPartPresent(boss, part)) {
      world.events.push({ kind: 'explosion', x: part.x, y: part.y, size: 'large' });
    }
    part.alive = false;
  }
  for (const unit of world.air) {
    if (unit.look.startsWith('boss-part:')) {
      unit.alive = false;
    }
  }
  world.enemyShots = [];
  world.enemyBeams = [];
  world.enemyWaves = [];
  world.events.push({ kind: 'boss-defeated' });
}

/** A ship that breaks apart scatters its pieces where it died. */
function splitApart(
  world: World,
  unit: { readonly look: string; readonly x: number; readonly y: number }
): void {
  const pieces = isEnemyId(unit.look) ? ENEMIES[unit.look].splitsInto : undefined;
  if (isNil(pieces) || !isEnemyId(pieces.enemy)) {
    return;
  }
  scatterAirUnits(world, pieces.enemy, pieces.count, unit.x, unit.y);
}

function airTargets(world: World): Target[] {
  return world.air
    .filter(unit => unit.alive && !unit.gone && unit.y > -unit.radius)
    .map(unit => ({
      body: unit,
      vulnerable: true,
      frontArmor: unit.frontArmor,
      share: shareWithBoss(world, unit),
      kill: () => {
        unit.alive = false;
        if (unit.counted) {
          world.stats.enemiesKilled += 1;
        }
        world.events.push({
          kind: 'explosion',
          x: unit.x,
          y: unit.y,
          size: unit.radius > 16 ? 'medium' : 'small',
        });
        dropLoot(world, unit.x, unit.y, unit.credits, unit.drops, unit.carrier);
        splitApart(world, unit);
      },
    }));
}

function groundTargets(world: World): Target[] {
  return world.ground
    .filter(
      unit =>
        unit.destructible && unit.alive && isOnScreenVertically(world, unit.y, ON_SCREEN_MARGIN)
    )
    .map(unit => ({
      body: unit,
      vulnerable: true,
      frontArmor: 0,
      kill: () => {
        unit.alive = false;
        const { placement } = unit;
        const credits = !isNil(unit.turret)
          ? TURRETS[unit.turret].credits
          : placement.kind === 'structure'
            ? STRUCTURES[placement.structure].credits
            : 0;
        if (placement.kind === 'hidden-target') {
          world.stats.secretFound = true;
        }
        world.events.push({ kind: 'explosion', x: unit.x, y: unit.y, size: 'medium' });
        dropLoot(world, unit.x, unit.y, credits, 'none', false);
      },
    }));
}

function bossTargets(world: World): Target[] {
  const { boss } = world;
  if (isNil(boss) || boss.defeated) {
    return [];
  }
  if (!isBossVisible(boss)) {
    return [];
  }
  const core = coreOf(boss);
  if (isNil(core)) {
    return [];
  }
  const share = coreShare(world, core);
  const coreOpen = isPartVulnerable(world, boss, core);
  const armour = shieldShare(boss);
  return boss.parts
    .filter(part => isPartPresent(boss, part))
    .map((part): Target => {
      if (part === core) {
        return {
          body: core,
          vulnerable: coreOpen,
          frontArmor: 0,
          damageShare: armour,
          kill: () => killCore(world, core),
        };
      }
      return {
        body: part,
        vulnerable: part.role === 'hull' ? coreOpen : isPartVulnerable(world, boss, part),
        frontArmor: 0,
        sturdy: part.role === 'hull',
        damageShare: part.role === 'hull' ? armour : 1,
        share,
        kill: () => {
          part.alive = false;
          world.events.push({ kind: 'explosion', x: part.x, y: part.y, size: 'medium' });
          dropLoot(world, part.x, part.y, part.credits, 'elite', false);
        },
      };
    });
}

/** The boss has one health, its core's: when it runs out the whole boss falls. */
function killCore(world: World, core: BossPartState): void {
  core.alive = false;
  world.events.push({ kind: 'explosion', x: core.x, y: core.y, size: 'large' });
  dropLoot(world, core.x, core.y, core.credits, 'elite', false);
  killBoss(world);
}

/** Every hit on a piece of the boss also comes off the boss's one health. */
function coreShare(world: World, core: BossPartState): (dealt: number) => void {
  return dealt => {
    if (!core.alive) {
      return;
    }
    core.hp -= dealt;
    core.hitFlash = HIT_FLASH;
    if (core.hp <= 0) {
      killCore(world, core);
    }
  };
}

/** A boss part flying on its own still belongs to the boss. */
function shareWithBoss(
  world: World,
  unit: { readonly look: string }
): ((dealt: number) => void) | undefined {
  const core = isNil(world.boss) || world.boss.defeated ? undefined : coreOf(world.boss);
  return isNil(core) || !unit.look.startsWith('boss-part:') ? undefined : coreShare(world, core);
}

function asteroidTargets(world: World): Target[] {
  return world.asteroids
    .filter(rock => rock.alive && rock.y > -rock.radius)
    .map(rock => ({
      body: rock,
      vulnerable: true,
      frontArmor: 0,
      kill: () => {
        rock.alive = false;
        world.events.push({ kind: 'debris', x: rock.x, y: rock.y, strength: rock.radius * 2 });
        if (rock.radius > 20) {
          spawnPickup(world, 'credit-silver', rock.x, rock.y);
        }
      },
    }));
}

export function collectTargets(world: World): Target[] {
  return [
    ...airTargets(world),
    ...groundTargets(world),
    ...bossTargets(world),
    ...asteroidTargets(world),
  ];
}

/**
 * Front plating soaks part of every hit from below; a shielded part only sparks. What a part
 * passes on to the boss's health is at most what it had left.
 */
export function hurt(world: World, target: Target, amount: number, fromBelow: boolean): void {
  const { body } = target;
  if (!body.alive) {
    return;
  }
  world.events.push({ kind: 'hit', x: body.x, y: body.y });
  if (!target.vulnerable) {
    return;
  }
  const dealt = amount * (fromBelow ? 1 - target.frontArmor : 1) * (target.damageShare ?? 1);
  body.hitFlash = HIT_FLASH;
  const sturdy = target.sturdy === true;
  const taken = sturdy ? dealt : Math.min(dealt, body.hp);
  if (!sturdy) {
    body.hp -= dealt;
  }
  target.share?.(taken);
  if (body.alive && body.hp <= 0) {
    target.kill();
  }
}
