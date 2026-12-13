import { isNil } from 'lodash-es';

import { themeAt } from '../../domain/level/track';
import type { World } from '../../domain/sim/world';
import { rigOf } from '../render/enemy-rigs';
import type { InstanceWriter } from './instance-writer';
import type { Looks } from './looks';
import { hasGround } from './surface-textures';

const SHADOW_ALPHA = 0.5;
/** The light comes from the top left, so a shadow falls this far right and down per unit of height. */
const SHADOW_SLANT = { x: 0.45, y: 0.75 } as const;
const LIGHT_RADIUS = { on: 4, off: 2 } as const;
const AURA = { radius: 30, swing: 4, alpha: 0.5 } as const;

export interface RigPose {
  readonly look: string;
  readonly x: number;
  readonly y: number;
  readonly alpha: number;
  readonly flash: number;
  /** A boss grows and turns; everything else keeps its baked size, nose down. */
  readonly scale?: number;
  readonly rotation?: number;
}

/** Where a point of the rig lands on screen once the pose has scaled and turned it. */
function placed(pose: RigPose, x: number, y: number): { x: number; y: number } {
  const scale = pose.scale ?? 1;
  const rotation = pose.rotation ?? 0;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  return {
    x: pose.x + (x * cos - y * sin) * scale,
    y: pose.y + (x * sin + y * cos) * scale,
  };
}

/**
 * Puts rigged enemies on screen in three passes so nothing overlaps wrongly: the shadows on the
 * ground, then the bodies with their rotors, then the glowing parts — plumes, lights, auras.
 */
export class RigWriter {
  constructor(
    private readonly instances: InstanceWriter,
    private readonly looks: Looks
  ) {}

  /** Whether there is ground under this point of the window for a shadow to fall on. */
  groundUnder(world: World, y: number): boolean {
    const theme = themeAt(world.level.terrain, world.scroll - y);
    return !isNil(theme) && hasGround(theme);
  }

  shadows(world: World, poses: readonly RigPose[]): void {
    const { instances, looks } = this;
    instances.setBlend('alpha');
    for (const pose of poses) {
      const { height } = rigOf(pose.look);
      const x = pose.x + height * SHADOW_SLANT.x;
      const y = pose.y + height * SHADOW_SLANT.y;
      if (this.groundUnder(world, y)) {
        instances.stamp(looks.enemyShadow(pose.look), x, y, {
          alpha: SHADOW_ALPHA * pose.alpha,
          scale: pose.scale,
          rotation: pose.rotation,
        });
      }
    }
  }

  bodies(poses: readonly RigPose[], time: number): void {
    const { instances, looks } = this;
    instances.setBlend('alpha');
    for (const pose of poses) {
      instances.stamp(looks.enemyBody(pose.look), pose.x, pose.y, {
        alpha: pose.alpha,
        flash: pose.flash,
        scale: pose.scale,
        rotation: pose.rotation,
      });
      for (const rotor of rigOf(pose.look).rotors) {
        const at = placed(pose, rotor.x, rotor.y);
        instances.stamp(looks.rotor(rotor.blades), at.x, at.y, {
          rotation: time * rotor.speed,
          scale: looks.rotorScale(rotor.radius) * (pose.scale ?? 1),
          alpha: pose.alpha,
        });
      }
    }
  }

  glows(poses: readonly RigPose[], time: number): void {
    const { instances, looks } = this;
    instances.setBlend('add');
    const plume = looks.plumeSize();
    for (const pose of poses) {
      const rig = rigOf(pose.look);
      for (const exhaust of rig.exhausts) {
        const direction = Math.sign(exhaust.length);
        const flicker = 0.85 + 0.15 * Math.sin(time * 40 + exhaust.x * 3 + pose.x);
        const length = Math.abs(exhaust.length) * flicker;
        const scale = pose.scale ?? 1;
        const at = placed(pose, exhaust.x, exhaust.y + (direction * length) / 2);
        instances.stamp(looks.plume(exhaust.flame ?? 'hot'), at.x, at.y, {
          rotation: (direction < 0 ? Math.PI : 0) + (pose.rotation ?? 0),
          scaleX: (exhaust.width * 2 * scale) / plume.width,
          scaleY: (length * scale) / plume.length,
          alpha: pose.alpha,
        });
      }
      for (const light of rig.lights) {
        const on = Math.sin(time * 4 + light.phase) > 0.6;
        const at = placed(pose, light.x, light.y);
        instances.stamp(looks.glow(light.color), at.x, at.y, {
          scale: looks.glowScale(on ? LIGHT_RADIUS.on : LIGHT_RADIUS.off),
          alpha: pose.alpha,
        });
      }
      if (!isNil(rig.aura)) {
        instances.stamp(looks.glow(rig.aura), pose.x, pose.y, {
          scale: looks.glowScale(AURA.radius + Math.sin(time * 4) * AURA.swing),
          alpha: AURA.alpha * pose.alpha,
        });
      }
    }
  }
}
