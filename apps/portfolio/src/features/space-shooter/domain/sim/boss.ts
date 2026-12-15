import { isNil } from 'lodash-es';

import type { BossMove, BossPhase, BossSpec, PhaseAction } from '../bosses/boss-definition';
import { BOSSES } from '../bosses/bosses';
import type { BossEncounter } from '../level/level-definition';
import { createProgramMotion, type ProgramMotion } from './boss-program';
import { worldEmitter } from './emitter';
import { createWeaponState, rearmWeapon, stepWeapon } from './enemy-fire';
import { motionEnv } from './environment';
import { pullPlayer } from './gravity';
import { launchAirGroup } from './spawn-air';
import type { BossPartState, BossState, World } from './world';

/** Camouflage: the speed that gives it away entirely, and how fast the skin blends in and out. */
const CAMOUFLAGE = { revealingSpeed: 450, fadeIn: 6, fadeOut: 6 } as const;

/** How much harder than the catalogue guns a boss's own weapons hit. */
const BOSS_FIREPOWER = { 'mini-boss': 2, boss: 2.5 } as const;

/** The damage multiplier of everything the boss and its detached parts fire. */
const firepowerOf = (boss: BossState): number => BOSS_FIREPOWER[boss.spec.tier];

/** How quickly the boss grows or shrinks into a new phase's size, per second. */
const SCALE_RATE = 2.5;
/** Below this share of its warp fade the boss is out of the fight. */
const VISIBLE = 0.99;
/** Seconds a part takes to slide out from under the hull to its place. */
const DEPLOY_SECONDS = 1.2;
/** Where a sliding part starts, as a share of the way to its place: tucked under the hull. */
const TUCKED = 0.2;

function phaseWeapons(phase: BossPhase): BossState['weapons'] {
  return phase.weapons.map(item => ({ part: item.part, state: createWeaponState(item.weapon) }));
}

/** A phase's program, starting from the heading the boss has, skipping splits with nothing inside. */
function programFor(
  program: readonly BossMove[],
  spec: BossSpec,
  parts: readonly BossPartState[],
  heading: number
): ProgramMotion {
  return createProgramMotion(program, {
    facesPlayer: spec.facesPlayer,
    heading,
    canSplit: () => parts.some(part => part.inside && part.alive),
  });
}

export function createBoss(world: World, encounter: BossEncounter): BossState {
  const spec = BOSSES[encounter.boss];
  const env = motionEnv(world);
  const first = spec.phases[0];
  const scale = first.scale ?? 1;
  const parts: BossPartState[] = spec.parts.map(part => ({
    partId: part.id,
    role: part.role,
    offsetX: part.offset.x,
    offsetY: part.offset.y,
    shieldedBy: part.shieldedBy ?? [],
    credits: part.credits,
    baseRadius: part.radius,
    deploysIn: part.deploysIn ?? 0,
    shedIn: part.shedIn,
    splits: part.splits ?? 0,
    covers: part.covers,
    inside: part.inside ?? false,
    x: 0,
    y: 0,
    radius: part.radius * scale,
    hp: part.hp,
    maxHp: part.hp,
    hitFlash: 0,
    alive: true,
    attached: true,
  }));
  return {
    spec,
    x: env.fieldLeft + spec.entry[0] * env.fieldWidth,
    y: spec.entry[1] * env.viewHeight,
    radius: 0,
    parts,
    phase: 0,
    phaseTime: 0,
    invulnerable: 0,
    scale,
    camouflage: 0,
    motion: programFor(first.program, spec, parts, 0),
    weapons: phaseWeapons(first),
    spawnTimers: first.actions.map(() => 0),
    defeated: false,
  };
}

export function coreOf(boss: BossState): BossPartState | undefined {
  return boss.parts.find(part => part.role === 'core');
}

/** Whether the part has slid out yet; before its phase it is hidden inside the boss. */
const isDeployed = (boss: BossState, part: BossPartState): boolean => part.deploysIn <= boss.phase;

/** Whether the part is on the boss at all, seen or not. */
export const isPartOnBoss = (boss: BossState, part: BossPartState): boolean =>
  part.alive && part.attached && isDeployed(boss, part);

/** Whether the part is on the boss and in the fight; a part inside the hull only while it is open. */
export const isPartPresent = (boss: BossState, part: BossPartState): boolean =>
  isPartOnBoss(boss, part) && (!part.inside || boss.motion.pose().opened);

/** The boss is out of reach while it is gone in a warp. */
export const isBossVisible = (boss: BossState): boolean => boss.motion.pose().visibility >= VISIBLE;

/**
 * Whether a part takes damage now: not while the boss changes phase or is out of sight, nor
 * while its shield parts live.
 */
export function isPartVulnerable(world: World, boss: BossState, part: BossPartState): boolean {
  if (
    boss.invulnerable > 0 ||
    part.role === 'hull' ||
    !isPartPresent(boss, part) ||
    !isBossVisible(boss)
  ) {
    return false;
  }
  return part.shieldedBy.every(id => {
    const guard = boss.parts.find(candidate => candidate.partId === id);
    const detachedAlive = world.air.some(unit => unit.look === `boss-part:${id}` && unit.alive);
    return (isNil(guard) || !isPartPresent(boss, guard)) && !detachedAlive;
  });
}

/** The boss has its shield up: hits on its core and hull do little now. */
export function isShieldUp(boss: BossState): boolean {
  return !isNil(boss.spec.phases[boss.phase].shield) && boss.motion.pose().shielded;
}

/** What share of a hit on the core or hull gets through now. */
export function shieldShare(boss: BossState): number {
  return isShieldUp(boss) ? (boss.spec.phases[boss.phase].shield ?? 1) : 1;
}

function detach(
  world: World,
  boss: BossState,
  action: Extract<PhaseAction, { kind: 'detach' }>
): void {
  for (const id of action.parts) {
    const part = boss.parts.find(candidate => candidate.partId === id);
    if (isNil(part) || !part.alive || !part.attached) {
      continue;
    }
    part.attached = false;
    world.air.push({
      id: world.nextId++,
      look: `boss-part:${id}`,
      waveId: undefined,
      x: part.x,
      y: part.y,
      radius: part.radius,
      hp: part.hp,
      maxHp: part.maxHp,
      hitFlash: 0,
      alive: true,
      gone: false,
      credits: part.credits,
      drops: 'elite',
      carrier: false,
      frontArmor: 0,
      motion: createProgramMotion(action.program),
      weapons: action.weapons.map(createWeaponState),
      counted: false,
      firepower: firepowerOf(boss),
      hides: false,
      camouflage: 0,
    });
  }
}

function runAction(world: World, boss: BossState, action: PhaseAction): void {
  if (action.kind === 'detach') {
    detach(world, boss, action);
    return;
  }
  launchAirGroup(
    world,
    {
      waveId: undefined,
      enemy: action.enemy,
      count: action.count,
      formation: action.formation,
      movement: action.movement,
      weapons: undefined,
      carriers: [],
    },
    () => undefined
  );
}

/** Plating that breaks off in this phase falls away as wreckage. */
function shedParts(world: World, boss: BossState, index: number): void {
  for (const part of boss.parts) {
    if (part.shedIn !== index || !part.alive || !part.attached) {
      continue;
    }
    part.alive = false;
    world.events.push({ kind: 'debris', x: part.x, y: part.y, strength: part.radius * 3 });
    world.events.push({ kind: 'explosion', x: part.x, y: part.y, size: 'small' });
  }
}

function enterPhase(world: World, boss: BossState, index: number): void {
  const phase = boss.spec.phases[index];
  shedParts(world, boss, index);
  boss.phase = index;
  boss.phaseTime = 0;
  boss.invulnerable = phase.invulnerableOnStart;
  boss.motion = programFor(phase.program, boss.spec, boss.parts, boss.motion.pose().heading);
  boss.weapons = phaseWeapons(phase);
  boss.spawnTimers = phase.actions.map(() => 0);
  for (const action of phase.actions) {
    runAction(world, boss, action);
  }
  world.events.push({ kind: 'boss-phase', phase: index });
}

function tickActions(world: World, boss: BossState, dt: number): void {
  const phase = boss.spec.phases[boss.phase];
  phase.actions.forEach((action, index) => {
    if (action.kind !== 'spawn' || isNil(action.every)) {
      return;
    }
    boss.spawnTimers[index] += dt;
    if (boss.spawnTimers[index] < action.every) {
      return;
    }
    boss.spawnTimers[index] -= action.every;
    runAction(world, boss, action);
  });
}

/** How far a hull section has slid out: not at all once the part it covers is destroyed. */
function opening(boss: BossState, part: BossPartState, split: number): number {
  if (isNil(part.covers)) {
    return split;
  }
  const covered = boss.parts.find(candidate => candidate.partId === part.covers);
  return isNil(covered) || !covered.alive ? 0 : split;
}

/**
 * A camouflaged boss's skin takes the ground's colours slowly, and only while it keeps still
 * enough; moving, it lags behind the ground and shows, and once the move is over it shows at once.
 */
function blendIn(boss: BossState, speed: number, dt: number): void {
  const target = boss.motion.pose().camouflaged
    ? Math.max(0, 1 - speed / CAMOUFLAGE.revealingSpeed)
    : 0;
  const rate = target > boss.camouflage ? CAMOUFLAGE.fadeIn : CAMOUFLAGE.fadeOut;
  boss.camouflage += (target - boss.camouflage) * Math.min(1, dt * rate);
}

/** How far a part has slid out of the hull in the phase it deploys in, 0…1, eased. */
function deployShare(boss: BossState, part: BossPartState): number {
  if (part.deploysIn !== boss.phase || part.deploysIn === 0) {
    return 1;
  }
  const share = Math.min(1, boss.phaseTime / DEPLOY_SECONDS);
  return share * share * (3 - 2 * share);
}

/** The attached parts ride the boss, turned with its heading and sized with its scale. */
function placeParts(boss: BossState, dt: number): void {
  const { heading, split } = boss.motion.pose();
  const cos = Math.cos(heading);
  const sin = Math.sin(heading);
  for (const part of boss.parts) {
    if (!part.attached) {
      continue;
    }
    const reach = TUCKED + (1 - TUCKED) * deployShare(boss, part);
    const x = (part.offsetX * reach + part.splits * opening(boss, part, split)) * boss.scale;
    const y = part.offsetY * reach * boss.scale;
    part.x = boss.x + x * cos - y * sin;
    part.y = boss.y + x * sin + y * cos;
    part.radius = part.baseRadius * boss.scale;
    part.hitFlash = Math.max(0, part.hitFlash - dt);
  }
}

export function stepBoss(world: World, dt: number): void {
  const { boss } = world;
  if (isNil(boss) || boss.defeated) {
    return;
  }
  boss.phaseTime += dt;
  boss.invulnerable = Math.max(0, boss.invulnerable - dt);
  const fromX = boss.x;
  const fromY = boss.y;
  boss.motion.step(boss, dt, motionEnv(world));
  blendIn(boss, Math.hypot(boss.x - fromX, boss.y - fromY) / dt, dt);
  const targetScale = boss.spec.phases[boss.phase].scale ?? 1;
  boss.scale += (targetScale - boss.scale) * Math.min(1, dt * SCALE_RATE);
  placeParts(boss, dt);
  const { pull } = boss.spec.phases[boss.phase];
  if (!isNil(pull) && isBossVisible(boss)) {
    pullPlayer(world, boss.x, boss.y, pull, dt);
  }
  const firepower = firepowerOf(boss);
  const target = { targetX: world.player.x, targetY: world.player.y };
  const armed = isBossVisible(boss) && !boss.motion.pose().camouflaged;
  for (const weapon of boss.weapons) {
    const part = boss.parts.find(candidate => candidate.partId === weapon.part);
    if (isNil(part) || !isPartPresent(boss, part) || !armed) {
      rearmWeapon(weapon.state);
      continue;
    }
    const mount = {
      owner: { kind: 'boss-part', partId: part.partId } as const,
      x: part.x,
      y: part.y,
    };
    stepWeapon(
      weapon.state,
      dt,
      { x: part.x, y: part.y, ...target },
      worldEmitter(world, mount, firepower)
    );
  }
  tickActions(world, boss, dt);
  const core = coreOf(boss);
  if (isNil(core)) {
    return;
  }
  const share = core.hp / core.maxHp;
  const next = boss.phase + 1;
  if (next < boss.spec.phases.length && share <= boss.spec.phases[boss.phase].untilHp) {
    enterPhase(world, boss, next);
  }
}
