import { beamTint } from '../content/elements';
import type { ShotEmitter } from './enemy-fire';
import { createEnemyShot, traitsOf } from './enemy-shots';
import type { BeamOwner, World } from './world';

/** The gun that fires, and where it stands as it fires. */
export interface GunMount {
  readonly owner: BeamOwner;
  readonly x: number;
  readonly y: number;
}

/** The damage multiplier of the rank and file — air ships and ground guns; bosses carry their own. */
export const LINE_FIREPOWER = 1.5;

/**
 * Enemy guns write their shots and beams straight into the world; `firepower` multiplies the
 * damage of everything the owner fires — a boss hits harder than the catalogue gun it carries.
 */
export function worldEmitter(world: World, mount: GunMount, firepower = 1): ShotEmitter {
  return {
    shot: (tuning, projectile, x, y, angle) => {
      const base = traitsOf(tuning, world.level.homingSeconds, world.level.element);
      const traits = { ...base, damageScale: base.damageScale * firepower };
      world.enemyShots.push(createEnemyShot(projectile, x, y, angle, traits));
      world.events.push({ kind: 'enemy-fire' });
    },
    wave: (tuning, pattern, x, y, angle) => {
      for (let index = 0; index < pattern.count; index++) {
        world.enemyWaves.push({
          x,
          y,
          radius: -index * pattern.spacing,
          speed: pattern.speed * (tuning?.speed ?? 1),
          width: pattern.width,
          angle,
          arcHalf: (pattern.arcDegrees * Math.PI) / 360,
          damage: pattern.damage * (tuning?.damage ?? 1) * firepower,
          reach: pattern.reach,
          stun: 0,
          struck: false,
        });
      }
      world.events.push({ kind: 'enemy-fire' });
    },
    beam: (tuning, pattern, x, y, angle) => {
      world.enemyBeams.push({
        owner: mount.owner,
        muzzleX: x - mount.x,
        muzzleY: y - mount.y,
        scarTimer: 0,
        tint: beamTint(pattern.tint, world.level.element),
        x,
        y,
        angle,
        sweep: (pattern.sweepDegrees * Math.PI) / 180,
        width: pattern.width,
        damagePerSecond: pattern.damagePerSecond * (tuning?.damage ?? 1) * firepower,
        telegraph: pattern.telegraph,
        duration: pattern.duration,
        age: 0,
      });
    },
  };
}
