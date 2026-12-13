import { isNil } from 'lodash-es';

import type { FrontWeaponKind } from '../domain/hangar/front-weapons';
import type { OwnedWeapon, SpecialKind } from '../domain/hangar/loadout';
import { coreOf } from '../domain/sim/boss';
import { chargesLeft } from '../domain/sim/charges';
import { activeWeapon } from '../domain/sim/player-weapons';
import type { World } from '../domain/sim/world';

/**
 * Hull and barrier as one bar: the hull fills from the left, the barrier follows right after it,
 * each its share of the whole bar, which is as long as both at full strength.
 */
export interface ArmourBar {
  readonly hull: number;
  readonly barrier: number;
}

export function armourBarOf({
  hull,
  hullMax,
  barrier,
  barrierMax,
}: {
  readonly hull: number;
  readonly hullMax: number;
  readonly barrier: number;
  readonly barrierMax: number;
}): ArmourBar {
  const whole = hullMax + barrierMax;
  if (whole <= 0) {
    return { hull: 0, barrier: 0 };
  }
  return {
    hull: Math.max(0, hull) / whole,
    barrier: Math.max(0, barrier) / whole,
  };
}

export interface HudSnapshot {
  readonly armour: ArmourBar;
  readonly lives: number;
  /** Lives the level gives, so the HUD shows the lost ones too. */
  readonly livesTotal: number;
  readonly credits: number;
  readonly charges: Readonly<Record<SpecialKind, number>>;
  readonly active: Readonly<Record<SpecialKind, boolean>>;
  readonly weapon: FrontWeaponKind;
  /** Every weapon the ship carries with its bought level; the HUD offers a switch when there are several. */
  readonly arsenal: readonly OwnedWeapon[];
  /** Share of the boost time left, against the most there has been, while a boost is on. */
  readonly boost: number | undefined;
  readonly progress: number;
  /** The boss's health share while it fights, otherwise `undefined`. */
  readonly boss: number | undefined;
}

/** The numbers the HUD shows, as shares of their maximum where a bar draws them. */
export function hudOf(world: World): HudSnapshot {
  const { player, loadout, level, boss } = world;
  const core = isNil(boss) || boss.defeated ? undefined : coreOf(boss);
  const weapon = activeWeapon(world);
  return {
    armour: armourBarOf({
      hull: player.hull,
      hullMax: loadout.hull,
      barrier: player.barrier,
      barrierMax: loadout.barrier,
    }),
    lives: player.lives,
    livesTotal: level.lives,
    credits: world.stats.credits,
    charges: {
      shield: chargesLeft(player.charges.shield),
      missiles: chargesLeft(player.charges.missiles),
      ring: chargesLeft(player.charges.ring),
    },
    active: {
      shield: player.shieldTime > 0,
      missiles: world.playerShots.some(shot => shot.kind === 'missile'),
      ring: world.playerShots.some(shot => shot.kind === 'ring'),
    },
    weapon: weapon.kind,
    arsenal: loadout.arsenal,
    boost: player.boostPeak > 0 ? player.boostTime / player.boostPeak : undefined,
    progress: Math.min(1, world.scroll / (level.boss?.at ?? level.track.length)),
    boss: isNil(core) ? undefined : Math.max(0, core.hp) / core.maxHp,
  };
}
