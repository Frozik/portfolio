import { assertNever } from '@frozik/utils/assert/assertNever';
import { isNil } from 'lodash-es';

import type { Aim, FirePattern } from '../content/fire-pattern-spec';
import { FIRE_PATTERNS } from '../content/fire-patterns';
import type { ProjectileId } from '../content/projectiles';
import type { ShotTuning, WeaponSpec } from '../content/weapon';

/** Angles are radians from straight down the screen, positive turning to the right. */
export interface ShotEmitter {
  shot(
    tuning: ShotTuning | undefined,
    projectile: ProjectileId,
    x: number,
    y: number,
    angle: number
  ): void;
  beam(
    tuning: ShotTuning | undefined,
    pattern: BeamPattern,
    x: number,
    y: number,
    angle: number
  ): void;
  /** `angle` points the middle of the arcs. */
  wave(
    tuning: ShotTuning | undefined,
    pattern: WavePattern,
    x: number,
    y: number,
    angle: number
  ): void;
}

type BeamPattern = Extract<FirePattern, { readonly kind: 'beam' }>;
type WavePattern = Extract<FirePattern, { readonly kind: 'wave' }>;

export interface WeaponState {
  readonly spec: WeaponSpec;
  timer: number;
  volleys: number;
  burstLeft: number;
  burstTimer: number;
  /** Volleys of the salvo still to come, and the seconds to the next. */
  salvoLeft: number;
  salvoTimer: number;
  spiralAngle: number;
}

export interface FireOrigin {
  readonly x: number;
  readonly y: number;
  readonly targetX: number;
  readonly targetY: number;
}

const DEGREE = Math.PI / 180;

export function createWeaponState(spec: WeaponSpec): WeaponState {
  return {
    spec,
    timer: spec.delay,
    volleys: 0,
    burstLeft: 0,
    burstTimer: 0,
    salvoLeft: 0,
    salvoTimer: 0,
    spiralAngle: 0,
  };
}

/** A gun out of the fight starts over from its delay when it comes back, a hidden one included. */
export function rearmWeapon(state: WeaponState): void {
  state.timer = state.spec.delay;
  state.volleys = 0;
  state.burstLeft = 0;
  state.burstTimer = 0;
  state.salvoLeft = 0;
  state.salvoTimer = 0;
}

export function isCharging(state: WeaponState): boolean {
  return state.timer > 0 && state.timer <= FIRE_PATTERNS[state.spec.pattern].telegraph;
}

function aimAngle(aim: Aim, origin: FireOrigin, volleys: number): number {
  switch (aim.kind) {
    case 'player':
      return Math.atan2(origin.targetX - origin.x, origin.targetY - origin.y);
    case 'down':
      return 0;
    case 'angle':
      return aim.degrees * DEGREE;
    case 'rotating':
      return volleys * aim.degreesPerVolley * DEGREE;
    default:
      return assertNever(aim);
  }
}

function fireVolley(state: WeaponState, origin: FireOrigin, emit: ShotEmitter): void {
  const pattern = FIRE_PATTERNS[state.spec.pattern];
  const x = origin.x + (state.spec.muzzle?.x ?? 0);
  const y = origin.y + (state.spec.muzzle?.y ?? 0);
  const at = { ...origin, x, y };
  switch (pattern.kind) {
    case 'burst':
    case 'spiral':
      state.burstLeft = pattern.shots;
      state.burstTimer = 0;
      break;
    case 'spread': {
      const center = aimAngle(pattern.aim, at, state.volleys);
      const arc = pattern.arcDegrees * DEGREE;
      for (let index = 0; index < pattern.count; index++) {
        const share = pattern.count === 1 ? 0.5 : index / (pattern.count - 1);
        emit.shot(state.spec.tuning, pattern.projectile, x, y, center - arc / 2 + arc * share);
      }
      break;
    }
    case 'ring':
      for (let index = 0; index < pattern.count; index++) {
        emit.shot(
          state.spec.tuning,
          pattern.projectile,
          x,
          y,
          (index / pattern.count) * 2 * Math.PI + state.volleys * pattern.phaseStepDegrees * DEGREE
        );
      }
      break;
    case 'drop':
      emit.shot(state.spec.tuning, pattern.projectile, x, y, 0);
      break;
    case 'beam':
      emit.beam(state.spec.tuning, pattern, x, y, aimAngle(pattern.aim, at, state.volleys));
      break;
    case 'wave':
      emit.wave(state.spec.tuning, pattern, x, y, aimAngle(pattern.aim, at, state.volleys));
      break;
    default:
      assertNever(pattern);
  }
  state.volleys += 1;
}

function stepBurst(state: WeaponState, dt: number, origin: FireOrigin, emit: ShotEmitter): void {
  const pattern = FIRE_PATTERNS[state.spec.pattern];
  if (pattern.kind !== 'burst' && pattern.kind !== 'spiral') {
    return;
  }
  state.burstTimer -= dt;
  while (state.burstLeft > 0 && state.burstTimer <= 0) {
    const x = origin.x + (state.spec.muzzle?.x ?? 0);
    const y = origin.y + (state.spec.muzzle?.y ?? 0);
    if (pattern.kind === 'burst') {
      emit.shot(
        state.spec.tuning,
        pattern.projectile,
        x,
        y,
        aimAngle(pattern.aim, { ...origin, x, y }, state.volleys)
      );
    } else {
      for (let arm = 0; arm < pattern.arms; arm++) {
        emit.shot(
          state.spec.tuning,
          pattern.projectile,
          x,
          y,
          state.spiralAngle + (arm / pattern.arms) * 2 * Math.PI
        );
      }
      state.spiralAngle += pattern.stepDegrees * DEGREE;
    }
    state.burstLeft -= 1;
    state.burstTimer += Math.max(pattern.interval, Number.EPSILON);
  }
}

/** The salvo's later volleys: each a volley of its own, from where the gun is at that moment. */
function stepSalvo(state: WeaponState, dt: number, origin: FireOrigin, emit: ShotEmitter): void {
  const { salvo } = state.spec;
  if (isNil(salvo) || state.salvoLeft <= 0) {
    return;
  }
  state.salvoTimer -= dt;
  while (state.salvoLeft > 0 && state.salvoTimer <= 0) {
    fireVolley(state, origin, emit);
    state.salvoLeft -= 1;
    state.salvoTimer += Math.max(salvo.interval, Number.EPSILON);
  }
}

/** Advances one gun: counts down (charging for its telegraph), fires its pattern, plays out bursts. */
export function stepWeapon(
  state: WeaponState,
  dt: number,
  origin: FireOrigin,
  emit: ShotEmitter
): void {
  state.timer -= dt;
  if (state.timer <= 0) {
    fireVolley(state, origin, emit);
    state.timer += state.spec.every;
    const { salvo } = state.spec;
    state.salvoLeft = isNil(salvo) ? 0 : salvo.count - 1;
    state.salvoTimer = salvo?.interval ?? 0;
  }
  stepSalvo(state, dt, origin, emit);
  stepBurst(state, dt, origin, emit);
}
