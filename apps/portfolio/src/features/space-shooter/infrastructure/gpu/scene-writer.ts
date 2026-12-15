import { assertNever } from '@frozik/utils/assert/assertNever';
import { isNil } from 'lodash-es';

import type { BeamTint } from '../../domain/content/fire-pattern-spec';
import { PROJECTILES } from '../../domain/content/projectiles';
import { BEAM_REACH, beamAngle, isBeamLive } from '../../domain/sim/enemy-shots';
import { activeWeapon, beamWidth, isBeamFiring } from '../../domain/sim/player-weapons';
import { RESCUE_SECONDS } from '../../domain/sim/units';
import type { EnemyBeam, PlayerShot, SimEvent, World } from '../../domain/sim/world';
import { PALETTE } from '../render/neon';
import { heading, PLAYER_SHOT_TINT } from '../render/shot-art';
import { FLAK_SPIN } from '../render/turret-art';
import { bossPartPoses, writeBoss, writeCoreShadow } from './boss-writer';
import { rgbOf } from './color';
import { Effects } from './effects';
import type { InstanceWriter } from './instance-writer';
import type { Looks } from './looks';
import { type RigPose, RigWriter } from './rig-writer';
import type { Sandworm } from './sandworm-motion';
import { writeSandwormPlumes } from './sandworm-writer';
import { writeScars } from './scar-writer';
import { writeEnemyWaves } from './wave-writer';

const DRAW_MARGIN = 160;
const BEAM_COLOR = '#8fb8ff';
const BARRIER_FLASH_SECONDS = 0.3;
const PICKUP_FADE_AGE = 11;
const BEAM_TINT: Readonly<Record<BeamTint, string>> = {
  laser: PALETTE.enemyShot,
  rail: '#d6ecff',
  red: '#ff4646',
  torch: '#ffb060',
  arc: '#a0d8ff',
  ion: '#b48cff',
  cryo: '#9fefff',
  flame: '#ff7a2a',
  acid: '#9cff3a',
  void: '#7b4bff',
};
/** The flicker over a ship whose controls an EMP has numbed. */
const STUN = { color: '#7fd0ff', radius: 22, alpha: 0.8, crackle: 37 } as const;
/** The rime over a ship that frost has slowed. */
const FROST = '#e6fbff';
/** How far a hiding ship fades into the ground; a ghost of it is left. */
const HIDDEN_DEPTH = 0.85;
/** Radians per second an energy clot turns, so its lobes churn. */
const CLOT_SPIN = 7;
const BLINK_RATE = 40;
/** How far behind a missile its exhaust glows. */
const MISSILE_TAIL = 8;
const PLAYER_SHIP = 'player:iskra';
const GROUND_FLASH = 0.7;
const RESCUE_RING = { radius: 20, thickness: 1.4 } as const;

const HEAL = rgbOf(PALETTE.heal);

const flashOf = (hitFlash: number, strength = 1): number => (hitFlash > 0 ? strength : 0);

/**
 * Turns the world into the frame's sprite instances, layer by layer as the screen stacks them:
 * ground, rocks, pickups, enemies, the boss, beams, the ship, shots and sparks. Nothing is painted
 * here — only positions, turns and atlas cells are written.
 */
export class SceneWriter {
  private readonly effects = new Effects();
  private readonly rigs: RigWriter;
  private barrierFlash = 0;

  constructor(
    private readonly instances: InstanceWriter,
    private readonly looks: Looks
  ) {
    this.rigs = new RigWriter(instances, looks);
  }

  write(
    world: World,
    worms: readonly Sandworm[],
    events: readonly SimEvent[],
    dt: number,
    time: number
  ): void {
    this.effects.absorb(events);
    if (events.some(event => event.kind === 'player-hit' && event.barrier)) {
      this.barrierFlash = BARRIER_FLASH_SECONDS;
    }
    this.barrierFlash = Math.max(0, this.barrierFlash - dt);
    const { instances } = this;
    instances.reset();
    const boss = !isNil(world.boss) && !world.boss.defeated ? world.boss : undefined;
    const air = this.airPoses(world);
    this.ground(world, worms, time);
    const flying = isNil(boss) ? air : [...air, ...bossPartPoses(boss, time)];
    this.rigs.shadows(world, [...flying, ...playerPose(world, time)]);
    if (!isNil(boss)) {
      writeCoreShadow(instances, this.looks, this.rigs, world, boss);
    }
    this.rocks(world);
    this.pickups(world, time);
    this.rigs.bodies(air, time);
    this.rigs.glows(air, time);
    this.telegraphs(world, time);
    if (!isNil(boss)) {
      writeBoss(instances, this.looks, this.rigs, world, boss, time);
    }
    this.enemyBeams(world);
    writeEnemyWaves(instances, world);
    this.playerShots(world);
    this.player(world, time);
    this.enemyShots(world, time);
    this.effects.emit(instances, dt);
  }

  private visible(world: World, y: number): boolean {
    return y > -DRAW_MARGIN && y < world.level.view.height + DRAW_MARGIN;
  }

  private ground(world: World, worms: readonly Sandworm[], time: number): void {
    const { instances, looks } = this;
    writeScars(instances, looks, world);
    writeSandwormPlumes(instances, looks, world, worms);
    instances.setBlend('alpha');
    for (const unit of world.ground) {
      if (!this.visible(world, unit.y)) {
        continue;
      }
      const { placement } = unit;
      const base = looks.groundBase(placement, unit.index, unit.rescued, !unit.alive, time);
      const alpha = placement.kind === 'hidden-target' ? 0.12 + 0.1 * Math.sin(time * 2) : 1;
      instances.stamp(base, unit.x, unit.y, { alpha, flash: flashOf(unit.hitFlash, GROUND_FLASH) });
      if (unit.alive && !isNil(unit.turret)) {
        const spin = unit.turret === 'flak' ? time * FLAK_SPIN : 0;
        instances.stamp(looks.turretHead(unit.turret), unit.x, unit.y, {
          rotation: -unit.aim + spin,
          flash: flashOf(unit.hitFlash, GROUND_FLASH),
        });
      }
    }
    instances.setBlend('add');
    for (const unit of world.ground) {
      if (unit.rescueProgress > 0 && !unit.rescued && this.visible(world, unit.y)) {
        const sweep = Math.min(1, unit.rescueProgress / RESCUE_SECONDS);
        instances.ring(unit.x, unit.y, RESCUE_RING.radius, RESCUE_RING.thickness, HEAL, 1, sweep);
      }
    }
  }

  private rocks(world: World): void {
    const { instances, looks } = this;
    instances.setBlend('alpha');
    for (const rock of world.asteroids) {
      instances.rock(
        looks.rock(rock.seed),
        rock.x,
        rock.y,
        rock.radius,
        rock.rotation,
        flashOf(rock.hitFlash)
      );
    }
  }

  private pickups(world: World, time: number): void {
    const { instances, looks } = this;
    for (const item of world.pickups) {
      if (item.age > PICKUP_FADE_AGE && Math.sin(time * 20) < 0) {
        continue;
      }
      instances.stamp(looks.pickup(item.pickup, time + item.x), item.x, item.y);
    }
  }

  private airPoses(world: World): readonly RigPose[] {
    return world.air
      .filter(unit => this.visible(world, unit.y))
      .map(unit => ({
        look: unit.look,
        x: unit.x,
        y: unit.y,
        alpha: 1 - unit.camouflage * HIDDEN_DEPTH,
        flash: flashOf(unit.hitFlash),
      }));
  }

  private telegraphs(world: World, time: number): void {
    const { instances, looks } = this;
    if (Math.sin(time * 30) <= 0) {
      return;
    }
    instances.setBlend('add');
    const glow = looks.glow(PALETTE.enemy);
    for (const unit of world.air) {
      if (this.visible(world, unit.y) && unit.motion.telegraphing()) {
        instances.stamp(glow, unit.x, unit.y, { scale: looks.glowScale(16) });
      }
    }
  }

  private enemyBeams(world: World): void {
    const { instances, looks } = this;
    instances.setBlend('add');
    for (const beam of world.enemyBeams) {
      const [toX, toY] = beamEnd(beam);
      if (isBeamLive(beam)) {
        this.instances.stretch(
          looks.beam(BEAM_TINT[beam.tint], beam.width),
          beam.x,
          beam.y,
          toX,
          toY,
          1,
          1
        );
      } else if (beam.age < beam.telegraph) {
        const share = beam.age / beam.telegraph;
        const eased = share * share * (3 - 2 * share);
        this.instances.stretch(
          looks.beamWarning(),
          beam.x,
          beam.y,
          toX,
          toY,
          0.06 + 0.3 * eased,
          1
        );
        instances.stamp(looks.glow(PALETTE.enemyShot), beam.x, beam.y, {
          scale: looks.glowScale(3 + 7 * eased),
        });
      }
    }
  }

  private playerShots(world: World): void {
    const { instances } = this;
    instances.setBlend('add');
    for (const shot of world.playerShots) {
      this.playerShot(shot);
    }
    const { player } = world;
    if (isBeamFiring(world)) {
      const width = beamWidth(activeWeapon(world).level);
      this.instances.stretch(
        this.looks.beam(BEAM_COLOR, width),
        player.x,
        player.y - 20,
        player.x,
        -20,
        1,
        1
      );
    }
  }

  private playerShot(shot: PlayerShot): void {
    const { instances, looks } = this;
    const color = PLAYER_SHOT_TINT[shot.kind];
    switch (shot.kind) {
      case 'impulse':
      case 'rear':
      case 'beam':
        instances.stamp(looks.capsule(shot.kind, color, 11, 2.8), shot.x, shot.y, {
          rotation: heading(shot.vx, shot.vy),
        });
        break;
      case 'fan':
        instances.stamp(looks.capsule(shot.kind, color, 7, 2.4), shot.x, shot.y, {
          rotation: heading(shot.vx, shot.vy),
        });
        break;
      case 'plasma':
        instances.stamp(looks.glow(color), shot.x, shot.y, {
          scale: looks.glowScale(shot.radius * 2.2),
        });
        break;
      case 'vortex':
        instances.stamp(looks.glow(color), shot.x, shot.y, { scale: looks.glowScale(5) });
        break;
      case 'missile': {
        const speed = Math.hypot(shot.vx, shot.vy) || 1;
        instances.stamp(
          looks.glow(color),
          shot.x - (shot.vx / speed) * MISSILE_TAIL,
          shot.y - (shot.vy / speed) * MISSILE_TAIL,
          { scale: looks.glowScale(6) }
        );
        instances.setBlend('alpha');
        instances.stamp(looks.playerMissile(), shot.x, shot.y, {
          rotation: heading(shot.vx, shot.vy),
        });
        instances.setBlend('add');
        break;
      }
      case 'ring':
        instances.stamp(looks.glow(color), shot.x, shot.y, { scale: looks.glowScale(6) });
        break;
      default:
        assertNever(shot.kind);
    }
  }

  private player(world: World, time: number): void {
    const { instances, looks } = this;
    const { player } = world;
    const ship = playerPose(world, time);
    this.rigs.bodies(ship, time);
    this.rigs.glows(ship, time);
    instances.setBlend('add');
    if (player.shieldTime > 0 && !(player.shieldTime < 0.5 && Math.sin(time * BLINK_RATE) < 0)) {
      instances.stamp(looks.shield(), player.x, player.y);
    }
    if (this.barrierFlash > 0) {
      instances.stamp(looks.barrierFlash(), player.x, player.y, {
        alpha: this.barrierFlash / BARRIER_FLASH_SECONDS,
      });
    }
    if (player.chilled > 0) {
      instances.stamp(looks.glow(FROST), player.x, player.y, {
        scale: looks.glowScale(STUN.radius),
        alpha: Math.min(1, player.chilled) * 0.55,
      });
    }
    if (player.stunned > 0) {
      const crackle = 0.5 + 0.5 * Math.abs(Math.sin(time * STUN.crackle));
      instances.stamp(looks.glow(STUN.color), player.x, player.y, {
        scale: looks.glowScale(STUN.radius * (0.8 + 0.4 * crackle)),
        alpha: STUN.alpha * crackle,
      });
    }
  }

  private enemyShots(world: World, time: number): void {
    const { instances, looks } = this;
    instances.setBlend('alpha');
    for (const shot of world.enemyShots) {
      const shape = PROJECTILES[shot.projectile].shape;
      const rotation =
        shape === 'needle' || shape === 'shard' || shape === 'bolt'
          ? heading(shot.vx, shot.vy)
          : shape === 'rocket'
            ? heading(shot.vx, shot.vy) + Math.PI
            : shape === 'mine'
              ? time
              : shape === 'clot'
                ? time * CLOT_SPIN
                : 0;
      instances.stamp(looks.enemyShot(shot.projectile, shot.tint), shot.x, shot.y, { rotation });
    }
    instances.setBlend('add');
    const pulse = 0.5 + 0.5 * Math.max(0, Math.sin(time * 8));
    for (const shot of world.enemyShots) {
      const shape = PROJECTILES[shot.projectile].shape;
      if (shape === 'mine') {
        instances.stamp(looks.glow(PALETTE.enemy), shot.x, shot.y, {
          scale: looks.glowScale(6),
          alpha: pulse,
        });
      } else if (shape === 'clot') {
        instances.stamp(looks.glow(PALETTE.ion), shot.x - shot.vx * 0.04, shot.y - shot.vy * 0.04, {
          scale: looks.glowScale(7),
          alpha: 0.6,
        });
      } else if (shape === 'rocket') {
        instances.stamp(
          looks.glow(PALETTE.elite),
          shot.x - shot.vx * 0.03,
          shot.y - shot.vy * 0.03,
          { scale: looks.glowScale(5) }
        );
      }
    }
  }
}

/** The player's ship, unless it is lost or blinking out after a hit. */
function playerPose(world: World, time: number): readonly RigPose[] {
  const { player } = world;
  const blinking = player.invulnerable > 0 && Math.sin(time * BLINK_RATE) < 0;
  if (world.status === 'failed' || blinking) {
    return [];
  }
  return [
    { look: PLAYER_SHIP, x: player.x, y: player.y, alpha: 1, flash: flashOf(player.hitFlash) },
  ];
}

function beamEnd(beam: EnemyBeam): readonly [number, number] {
  const angle = beamAngle(beam);
  return [beam.x + Math.sin(angle) * BEAM_REACH, beam.y + Math.cos(angle) * BEAM_REACH];
}
