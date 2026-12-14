import type { PickupId } from '../../domain/content/pickups';
import { BOLT_TAIL, NEEDLE_LENGTH, NEEDLE_WIDTH } from '../../domain/content/projectile-body';
import type { ProjectileTint } from '../../domain/content/projectile-spec';
import type { ProjectileId } from '../../domain/content/projectiles';
import { PROJECTILES } from '../../domain/content/projectiles';
import type { TurretId } from '../../domain/content/turrets';
import type { GroundPlacement } from '../../domain/level/level-definition';
import { paintBolt, paintEmp, paintShell } from '../render/bolt-art';
import {
  paintHiveRing,
  paintHullShield,
  paintHiveShell,
  paintSentinelHull,
  paintSentinelShield,
} from '../render/boss-art';
import { rigOf } from '../render/enemy-rigs';
import { paintGroundBase } from '../render/ground-art';
import { type Materials, missile, polygon } from '../render/metal-art';
import { glowDot, haloReach } from '../render/neon';
import { drawPickup } from '../render/pickup-art';
import { drawBarrierFlash, drawShield } from '../render/player-art';
import { paintPlume, paintRotor, paintShadow, PLUME, ROTOR_RADIUS } from '../render/rig-parts-art';
import type { Flame } from '../render/rigs/rig';
import { paintStone, stonePattern } from '../render/rock-art';
import {
  BEAM_GLOW,
  CAPSULE_GLOW,
  ENEMY_SHOT_TINT,
  MINE_GLOW,
  MINE_RADIUS,
  paintBeamSlice,
  paintCapsule,
  paintClot,
  paintShard,
  paintMine,
  paintNeedle,
  paintOrb,
  paintRocket,
  paintWarningSlice,
  SHOT_GLOW,
} from '../render/shot-art';
import { paintTurretHead } from '../render/turret-heads';
import { type Animation, frameOf, timeOf } from './animation';
import { groundLook } from './ground-looks';
import { ROCK_BAKE_RADIUS } from './instance-writer';
import type { AtlasCell, SpriteAtlas } from './sprite-atlas';

/** Flames flicker six times and pods pulse once in this loop, so both repeat seamlessly. */
const UNIT_LOOP: Animation = { frames: 12, period: (Math.PI * 2) / 5 };
const SHADOW_MARGIN = 4;
/** A clot's lobes reach past its radius. */
const CLOT_REACH = 1.3;
/** A shard's point reaches past its radius. */
const SHARD_REACH = 1.7;
const SHIELD_GLOW_MARGIN = 8;
const MISSILE_EXTENT = 12;
const HIVE_EXTENT = 50;
const HIVE_RING_EXTENT = 32;
const SENTINEL_EXTENT = 32;
const SENTINEL_SHIELD_EXTENT = 38;
const SHIELD_EXTENT = 54;
const BARRIER_EXTENT = 44;
const PICKUP_EXTENT = 22;
const TURRET_EXTENT = 30;
const GLOW_RADIUS = 32;
const BEAM_SLICE = 4;
const ROCK_VARIANTS = 16;

/**
 * Every picture of the sortie by name: how it is painted (with the agreed Canvas 2D art), how big
 * it is and how many frames its animation takes. Asking for one bakes it on first use.
 */
export class Looks {
  constructor(
    private readonly atlas: SpriteAtlas,
    private readonly materials: Materials
  ) {}

  /** An enemy's still body; its plumes, lights and rotors are stamped over it. */
  enemyBody(look: string): AtlasCell {
    const rig = rigOf(look);
    return this.atlas.cell(`body:${look}`, rig.extent, rig.extent, ctx =>
      rig.body(ctx, this.materials)
    );
  }

  /** The soft shadow an enemy casts on the ground below it. */
  enemyShadow(look: string): AtlasCell {
    const rig = rigOf(look);
    const extent = rig.extent + SHADOW_MARGIN;
    return this.atlas.cell(`shadow:${look}`, extent, extent, paintShadow(rig.silhouette));
  }

  /** A boss's shield drawn along the outline of one of its rigged sections. */
  hullShield(look: string): AtlasCell {
    const rig = rigOf(look);
    const extent = rig.extent + SHIELD_GLOW_MARGIN;
    return this.atlas.cell(`hull-shield:${look}`, extent, extent, paintHullShield(rig.silhouette));
  }

  /** The shadow of a boss core: the Hive's hexagon or the Sentinel's octagon. */
  coreShadow(hive: boolean): AtlasCell {
    const extent = (hive ? HIVE_EXTENT : SENTINEL_EXTENT) + SHADOW_MARGIN;
    return this.atlas.cell(
      `core-shadow:${hive}`,
      extent,
      extent,
      paintShadow(hive ? polygon(40, 6) : polygon(22, 8, Math.PI / 8))
    );
  }

  plume(flame: Flame): AtlasCell {
    return this.atlas.cell(
      `plume:${flame}`,
      PLUME.width / 2 + 1,
      PLUME.length / 2 + 1,
      paintPlume(flame)
    );
  }

  plumeSize(): typeof PLUME {
    return PLUME;
  }

  rotor(blades: number): AtlasCell {
    return this.atlas.cell(
      `rotor:${blades}`,
      ROTOR_RADIUS + 1,
      ROTOR_RADIUS + 1,
      paintRotor(blades)
    );
  }

  rotorScale(radius: number): number {
    return radius / ROTOR_RADIUS;
  }

  hiveShell(): AtlasCell {
    return this.atlas.cell('hive-shell', HIVE_EXTENT, HIVE_EXTENT, ctx =>
      paintHiveShell(ctx, this.materials)
    );
  }

  hiveRing(): AtlasCell {
    return this.atlas.cell('hive-ring', HIVE_RING_EXTENT, HIVE_RING_EXTENT, ctx =>
      paintHiveRing(ctx, this.materials)
    );
  }

  sentinelHull(): AtlasCell {
    return this.atlas.cell('sentinel-hull', SENTINEL_EXTENT, SENTINEL_EXTENT, ctx =>
      paintSentinelHull(ctx, this.materials)
    );
  }

  sentinelShield(): AtlasCell {
    return this.atlas.cell(
      'sentinel-shield',
      SENTINEL_SHIELD_EXTENT,
      SENTINEL_SHIELD_EXTENT,
      paintSentinelShield
    );
  }

  /** The player's homing missile, nose down; the renderer turns it along its flight. */
  playerMissile(): AtlasCell {
    return this.atlas.cell('player-missile', MISSILE_EXTENT, MISSILE_EXTENT, ctx =>
      missile(ctx, 0, 0, 1.3)
    );
  }

  shield(): AtlasCell {
    return this.atlas.cell('shield', SHIELD_EXTENT, SHIELD_EXTENT, ctx =>
      drawShield(ctx, 0, 0, 1, 0)
    );
  }

  barrierFlash(): AtlasCell {
    return this.atlas.cell('barrier', BARRIER_EXTENT, BARRIER_EXTENT, ctx =>
      drawBarrierFlash(ctx, 0, 0, 1)
    );
  }

  pickup(pickup: PickupId, time: number): AtlasCell {
    return this.animated(
      `pickup:${pickup}`,
      PICKUP_EXTENT,
      PICKUP_EXTENT,
      UNIT_LOOP,
      time,
      (ctx, at) => drawPickup(ctx, pickup, 0, 0, at, false)
    );
  }

  /** The head at rest; the renderer turns it to its aim (and spins the flak cross). */
  turretHead(turret: TurretId): AtlasCell {
    return this.atlas.cell(`turret:${turret}`, TURRET_EXTENT, TURRET_EXTENT, ctx =>
      paintTurretHead(ctx, this.materials, turret)
    );
  }

  /**
   * What stands on the ground. Bases of one kind share their picture; an anchored rock is its
   * own, cut from its own seed. Only what moves gets frames, each family over its own loop.
   */
  groundBase(
    placement: GroundPlacement,
    index: number,
    rescued: boolean,
    wrecked: boolean,
    time: number
  ): AtlasCell {
    const { name, extent, animation } = groundLook(placement, index, rescued, wrecked);
    return this.animated(name, extent, extent, animation, time, (ctx, at) =>
      paintGroundBase(ctx, this.materials, placement, index, rescued, wrecked, at)
    );
  }

  /** A drifting rock, one of a few outlines, unshaded: the shader lights it. */
  rock(seed: number): AtlasCell {
    const variant = Math.abs(Math.round(seed)) % ROCK_VARIANTS;
    const extent = ROCK_BAKE_RADIUS * 1.25;
    return this.atlas.cell(`rock:${variant}`, extent, extent, ctx =>
      paintStone(
        ctx,
        ROCK_BAKE_RADIUS,
        variant * 131,
        stonePattern(ctx, this.materials.stone, variant)
      )
    );
  }

  /** A soft glow with a white core, scaled to any radius. */
  glow(color: string): AtlasCell {
    return this.atlas.cell(`glow:${color}`, GLOW_RADIUS, GLOW_RADIUS, ctx =>
      glowDot(ctx, 0, 0, GLOW_RADIUS, color)
    );
  }

  /** A soft blot with no bright core, for marks on the ground; scaled like a glow. */
  blot(color: string): AtlasCell {
    return this.atlas.cell(`blot:${color}`, GLOW_RADIUS, GLOW_RADIUS, ctx => {
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, GLOW_RADIUS);
      gradient.addColorStop(0, color);
      gradient.addColorStop(0.55, color);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, GLOW_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  glowScale(radius: number): number {
    return radius / GLOW_RADIUS;
  }

  capsule(kind: string, color: string, length: number, width: number): AtlasCell {
    const reach = haloReach(width, CAPSULE_GLOW);
    return this.atlas.cell(
      `capsule:${kind}:${length}`,
      reach,
      length + reach,
      paintCapsule(color, length, width)
    );
  }

  enemyShot(projectile: ProjectileId, tint: ProjectileTint): AtlasCell {
    const spec = PROJECTILES[projectile];
    const color = ENEMY_SHOT_TINT[tint];
    switch (spec.shape) {
      case 'needle': {
        const reach = haloReach(0, SHOT_GLOW);
        return this.atlas.cell(
          `needle:${color}`,
          NEEDLE_WIDTH + reach,
          NEEDLE_LENGTH + reach,
          paintNeedle(color)
        );
      }
      case 'mine': {
        const extent = MINE_RADIUS + haloReach(1.2, MINE_GLOW);
        return this.atlas.cell('mine', extent, extent, paintMine);
      }
      case 'rocket':
        return this.atlas.cell('rocket', 6, 6, paintRocket);
      case 'bolt': {
        const extent = spec.radius * BOLT_TAIL + haloReach(0, SHOT_GLOW);
        return this.atlas.cell(
          `bolt:${color}:${spec.radius}`,
          extent,
          extent,
          paintBolt(color, spec.radius)
        );
      }
      case 'emp': {
        const extent = spec.radius + haloReach(0, SHOT_GLOW);
        return this.atlas.cell(`emp:${color}`, extent, extent, paintEmp(color, spec.radius));
      }
      case 'shell': {
        const extent = spec.radius + haloReach(0, SHOT_GLOW);
        return this.atlas.cell(`shell:${color}`, extent, extent, paintShell(color, spec.radius));
      }
      case 'shard': {
        const extent = spec.radius * SHARD_REACH + haloReach(0, SHOT_GLOW);
        return this.atlas.cell(`shard:${color}`, extent, extent, paintShard(color, spec.radius));
      }
      case 'clot': {
        const extent = spec.radius * CLOT_REACH + haloReach(0, SHOT_GLOW);
        return this.atlas.cell(`clot:${color}`, extent, extent, paintClot(color, spec.radius));
      }
      default: {
        const extent = spec.radius + haloReach(0, SHOT_GLOW);
        return this.atlas.cell(
          `orb:${color}:${spec.radius}`,
          extent,
          extent,
          paintOrb(color, spec.radius)
        );
      }
    }
  }

  /** A slice of a beam of core `width`; stretch it along its length. */
  beam(color: string, width: number): AtlasCell {
    const rounded = Math.max(1, Math.round(width));
    const extentX = rounded * 1.1 + BEAM_GLOW + 2;
    return this.atlas.cell(
      `beam:${color}:${rounded}`,
      extentX,
      BEAM_SLICE,
      paintBeamSlice(color, rounded)
    );
  }

  beamWarning(): AtlasCell {
    return this.atlas.cell('beam-warning', 8, BEAM_SLICE, paintWarningSlice);
  }

  get beamSlice(): number {
    return BEAM_SLICE;
  }

  private animated(
    name: string,
    extentX: number,
    extentY: number,
    animation: Animation,
    time: number,
    paint: (ctx: CanvasRenderingContext2D, at: number) => void
  ): AtlasCell {
    const frame = frameOf(animation, time);
    return this.atlas.cell(`${name}#${frame}`, extentX, extentY, ctx =>
      paint(ctx, timeOf(animation, frame))
    );
  }
}
