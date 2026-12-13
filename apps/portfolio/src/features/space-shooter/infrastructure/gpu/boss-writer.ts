import { isNil } from 'lodash-es';

import { assertNever } from '@frozik/utils/assert/assertNever';

import type { BossForm } from '../../domain/bosses/boss-definition';
import { isPartOnBoss, isPartPresent, isPartVulnerable, isShieldUp } from '../../domain/sim/boss';
import type { BossPartState, BossState, World } from '../../domain/sim/world';
import { HIVE_SPIN, hiveGlowRadius, sentinelGlowRadius } from '../render/boss-art';
import { PALETTE } from '../render/neon';
import { rgbOf } from './color';
import type { InstanceWriter } from './instance-writer';
import type { Looks } from './looks';
import type { RigPose, RigWriter } from './rig-writer';

const TETHER_WIDTH = 2;
const TETHER_ALPHA = 0.45;

const CORE_HEIGHT = 50;
const CORE_SHADOW_ALPHA = 0.5;

/** How far a perfectly matched skin fades into the ground; a ghost of the outline is left. */
const CAMOUFLAGE_DEPTH = 0.88;
/** Seconds a part takes to slide out to its full size. */
const DEPLOY_SECONDS = 1.2;
const RETICLE = { radius: 22, shrink: 10, thickness: 2, alpha: 0.9 } as const;
const SHIELD = { alpha: 0.85, swing: 0.15 } as const;
const RETICLE_TINT = rgbOf(PALETTE.enemy);

const blinkOf = (boss: BossState, time: number): number =>
  boss.invulnerable > 0 && Math.sin(time * 25) > 0 ? 0.6 : 1;

/** How much of the boss shows: it blinks while it cannot be hurt and fades as it blends in. */
const presence = (boss: BossState, time: number): number =>
  blinkOf(boss, time) * (1 - boss.camouflage * CAMOUFLAGE_DEPTH);

const formOf = (boss: BossState): BossForm => boss.spec.phases[boss.phase].form ?? boss.spec.form;

/** The Hive and the Sentinel have layered cores of their own; the other forms are rigs. */
const isRigForm = (form: BossForm): boolean => form !== 'hive' && form !== 'sentinel';

/** The boss's rigged core (for the forms that are rigs) and its attached parts, posed. */
export function bossPartPoses(boss: BossState, time: number): readonly RigPose[] {
  const form = formOf(boss);
  return boss.parts
    .filter(part => isShown(boss, part) && (part.role !== 'core' || isRigForm(form)))
    .map(part => poseOf(boss, part, time));
}

function poseOf(boss: BossState, part: BossPartState, time: number): RigPose {
  return {
    look: part.role === 'core' ? `boss-core:${formOf(boss)}` : `boss-part:${part.partId}`,
    x: part.x,
    y: part.y,
    alpha: presence(boss, time) * boss.motion.pose().visibility,
    flash: part.hitFlash > 0 ? 1 : 0,
    scale: boss.scale * deployShare(boss, part),
    rotation: boss.motion.pose().heading,
  };
}

/** A part inside the hull shows as soon as the hull begins to part, before it joins the fight. */
function isShown(boss: BossState, part: BossPartState): boolean {
  return part.inside
    ? isPartOnBoss(boss, part) && boss.motion.pose().split > 0
    : isPartPresent(boss, part);
}

function deployShare(boss: BossState, part: BossPartState): number {
  return part.deploysIn === boss.phase && part.deploysIn > 0
    ? Math.min(1, boss.phaseTime / DEPLOY_SECONDS)
    : 1;
}

/** The shadow of the boss's core on the ground, if there is ground under it. */
export function writeCoreShadow(
  instances: InstanceWriter,
  looks: Looks,
  rigs: RigWriter,
  world: World,
  boss: BossState
): void {
  const core = boss.parts.find(part => part.role === 'core');
  if (isNil(core) || isRigForm(formOf(boss))) {
    return;
  }
  const x = core.x + CORE_HEIGHT * 0.45;
  const y = core.y + CORE_HEIGHT * 0.75;
  if (rigs.groundUnder(world, y)) {
    instances.setBlend('alpha');
    instances.stamp(looks.coreShadow(boss.spec.tier === 'boss'), x, y, {
      alpha: CORE_SHADOW_ALPHA,
    });
  }
}

/** The boss: tethers to its attached parts, the parts, and its layered core. */
export function writeBoss(
  instances: InstanceWriter,
  looks: Looks,
  rigs: RigWriter,
  world: World,
  boss: BossState,
  time: number
): void {
  const alpha = presence(boss, time);
  const tether = looks.beam(PALETTE.enemy, TETHER_WIDTH);
  instances.setBlend('add');
  for (const part of boss.parts) {
    const tethered = (part.role === 'gun' || part.role === 'pod') && !part.inside;
    if (tethered && isPartPresent(boss, part)) {
      instances.stretch(tether, boss.x, boss.y, part.x, part.y, alpha * TETHER_ALPHA, 1);
    }
  }
  const parts = bossPartPoses(boss, time);
  rigs.bodies(parts, time);
  rigs.glows(parts, time);
  instances.setBlend('alpha');
  const core = boss.parts.find(part => part.role === 'core');
  if (!isNil(core)) {
    writeCore(instances, looks, world, boss, core, alpha, time);
  }
  writeHullShield(instances, looks, boss, time);
  writeWarpReticle(instances, boss, time);
  if (boss.motion.telegraphing() && Math.sin(time * 30) > 0) {
    instances.setBlend('add');
    instances.stamp(looks.glow(PALETTE.enemy), boss.x, boss.y, {
      scale: looks.glowScale(50),
      alpha: 0.6,
    });
    instances.setBlend('alpha');
  }
}

/** The core is built from layers so its parts can turn and pulse smoothly on the GPU. */
function writeCore(
  instances: InstanceWriter,
  looks: Looks,
  world: World,
  boss: BossState,
  core: BossPartState,
  alpha: number,
  time: number
): void {
  const flash = core.hitFlash > 0 ? 1 : 0;
  const form = formOf(boss);
  switch (form) {
    case 'hive':
      writeHive(instances, looks, core, alpha, flash, time);
      return;
    case 'sentinel':
      writeSentinel(instances, looks, world, boss, core, alpha, flash, time);
      return;
    case 'ram':
    case 'hunter':
    case 'chameleon-fighter':
    case 'chameleon-fortress':
    case 'chameleon-core':
    case 'borer':
    case 'mother-jelly':
    case 'citadel':
    case 'iceberg':
    case 'icebreaker':
    case 'foreman':
    case 'harvester':
    case 'golem':
    case 'volcano':
    case 'root-hive':
    case 'mother-bud':
    case 'mother-bloom':
    case 'twins':
    case 'flagship':
    case 'warden':
    case 'devourer':
    case 'devourer-maw':
      return;
    default:
      assertNever(form);
  }
}

function writeHive(
  instances: InstanceWriter,
  looks: Looks,
  core: BossPartState,
  alpha: number,
  flash: number,
  time: number
): void {
  const glow = looks.glow(PALETTE.enemy);
  instances.stamp(looks.hiveShell(), core.x, core.y, {
    alpha,
    flash,
    rotation: time * HIVE_SPIN.shell,
  });
  instances.stamp(looks.hiveRing(), core.x, core.y, {
    alpha,
    flash,
    rotation: time * HIVE_SPIN.ring,
  });
  instances.setBlend('add');
  instances.stamp(glow, core.x, core.y, {
    alpha,
    scale: looks.glowScale(hiveGlowRadius(time)),
  });
  instances.setBlend('alpha');
}

function writeSentinel(
  instances: InstanceWriter,
  looks: Looks,
  world: World,
  boss: BossState,
  core: BossPartState,
  alpha: number,
  flash: number,
  time: number
): void {
  const glow = looks.glow(PALETTE.enemy);
  instances.stamp(looks.sentinelHull(), core.x, core.y, { alpha, flash });
  instances.setBlend('add');
  instances.stamp(glow, core.x, core.y, {
    alpha,
    scale: looks.glowScale(sentinelGlowRadius(time)),
  });
  if (boss.invulnerable <= 0 && !isPartVulnerable(world, boss, core)) {
    instances.stamp(looks.sentinelShield(), core.x, core.y, { alpha });
  }
  instances.setBlend('alpha');
}

/**
 * While its shield is up a boss glows along the outline of its core and hull — the pieces whose
 * hits the shield weakens — so the player sees at once that shooting does little now.
 */
function writeHullShield(
  instances: InstanceWriter,
  looks: Looks,
  boss: BossState,
  time: number
): void {
  if (!isShieldUp(boss)) {
    return;
  }
  const alpha = SHIELD.alpha + Math.sin(time * 6) * SHIELD.swing;
  instances.setBlend('add');
  const form = formOf(boss);
  for (const part of boss.parts) {
    const covered = part.role === 'hull' || (part.role === 'core' && isRigForm(form));
    if (!covered || !isPartPresent(boss, part)) {
      continue;
    }
    const pose = poseOf(boss, part, time);
    instances.stamp(looks.hullShield(pose.look), pose.x, pose.y, {
      scale: pose.scale,
      rotation: pose.rotation,
      alpha: alpha * pose.alpha,
    });
  }
  instances.setBlend('alpha');
}

/** Where a warping boss will come out: a reticle that tightens until it does. */
function writeWarpReticle(instances: InstanceWriter, boss: BossState, time: number): void {
  const { aim, visibility } = boss.motion.pose();
  if (isNil(aim) || visibility >= 1) {
    return;
  }
  const pulse = (Math.sin(time * 6) + 1) / 2;
  instances.setBlend('add');
  instances.ring(
    aim.x,
    aim.y,
    RETICLE.radius - RETICLE.shrink * pulse,
    RETICLE.thickness,
    RETICLE_TINT,
    RETICLE.alpha
  );
  instances.setBlend('alpha');
}
