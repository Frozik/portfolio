import { assertNever } from '@frozik/utils/assert/assertNever';
import { clamp } from 'lodash-es';

import { DIVE_APPROACH_SHARE, MOVEMENTS, type MovementRef } from '../content/movements';
import type { NormalizedPoint } from '../units';
import { pointOnSpline } from './spline';

export interface MotionEnv {
  readonly playerX: number;
  readonly playerY: number;
  readonly fieldLeft: number;
  readonly fieldWidth: number;
  readonly viewHeight: number;
}

export interface Position {
  x: number;
  y: number;
}

/** A unit's way of moving; `step` answers `gone` once the unit has left for good. */
export interface Motion {
  step(body: Position, dt: number, env: MotionEnv): 'moving' | 'gone';
  /** True while the unit holds still and flashes before a dash. */
  telegraphing(): boolean;
}

const OFFSCREEN_MARGIN = 50;
/** A loitering diver drifts after the player at this share of its approach speed. */
const LOITER_DRIFT_SHARE = 0.5;

interface Placement {
  readonly mirror: boolean;
  readonly offsetX: number;
  readonly speed: number;
}

export function toView(
  point: NormalizedPoint,
  placement: Placement,
  env: MotionEnv
): { x: number; y: number } {
  const share = placement.mirror ? 1 - point[0] : point[0];
  return {
    x: env.fieldLeft + share * env.fieldWidth + placement.offsetX,
    y: point[1] * env.viewHeight,
  };
}

function isOffscreen(body: Position, env: MotionEnv): boolean {
  return (
    body.y > env.viewHeight + OFFSCREEN_MARGIN ||
    body.y < -OFFSCREEN_MARGIN * 2 ||
    body.x < env.fieldLeft - OFFSCREEN_MARGIN ||
    body.x > env.fieldLeft + env.fieldWidth + OFFSCREEN_MARGIN
  );
}

export function moveToward(body: Position, x: number, y: number, distance: number): boolean {
  const dx = x - body.x;
  const dy = y - body.y;
  const length = Math.hypot(dx, dy);
  if (length <= distance) {
    body.x = x;
    body.y = y;
    return true;
  }
  body.x += (dx / length) * distance;
  body.y += (dy / length) * distance;
  return false;
}

const EXIT_DIRECTION = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
const steady = (): boolean => false;

/** Where a unit of this movement first appears, before its motion takes over. */
export function entryPoint(ref: MovementRef, env: MotionEnv): { x: number; y: number } {
  const spec = MOVEMENTS[ref.id];
  const placement = {
    mirror: ref.mirror ?? false,
    offsetX: ref.offsetX ?? 0,
    speed: ref.speed ?? 1,
  };
  switch (spec.kind) {
    case 'path':
      return toView(spec.points[0], placement, env);
    case 'hover':
      return toView([spec.enter[0], -0.05], placement, env);
    case 'dive':
      return toView(spec.from, placement, env);
    case 'track-player':
    case 'sine-descent':
      return toView([0.5, -0.05], placement, env);
    case 'cross': {
      const fromLeft = (spec.from === 'left') !== placement.mirror;
      return {
        x: fromLeft ? env.fieldLeft - 30 : env.fieldLeft + env.fieldWidth + 30,
        y: spec.height * env.viewHeight,
      };
    }
    default:
      return assertNever(spec);
  }
}

export function createMotion(ref: MovementRef, env: MotionEnv): Motion {
  const spec = MOVEMENTS[ref.id];
  const placement = {
    mirror: ref.mirror ?? false,
    offsetX: ref.offsetX ?? 0,
    speed: ref.speed ?? 1,
  };
  let elapsed = 0;
  switch (spec.kind) {
    case 'path': {
      const points = spec.points.map(point => toView(point, placement, env));
      const duration = spec.duration / placement.speed;
      return {
        step: (body, dt) => {
          elapsed += dt;
          const point = pointOnSpline(points, elapsed / duration);
          body.x = point.x;
          body.y = point.y;
          return elapsed >= duration ? 'gone' : 'moving';
        },
        telegraphing: steady,
      };
    }
    case 'hover': {
      const target = toView(spec.enter, placement, env);
      let phase: 'enter' | 'hold' | 'exit' = 'enter';
      const [dirX, dirY] = EXIT_DIRECTION[spec.exit];
      return {
        step: (body, dt, stepEnv) => {
          const distance = spec.speed * placement.speed * dt;
          if (phase === 'enter' && moveToward(body, target.x, target.y, distance)) {
            phase = 'hold';
          } else if (phase === 'hold') {
            elapsed += dt;
            if (elapsed >= spec.hold) {
              phase = 'exit';
            }
          } else if (phase === 'exit') {
            body.x += dirX * distance;
            body.y += dirY * distance;
            return isOffscreen(body, stepEnv) ? 'gone' : 'moving';
          }
          return 'moving';
        },
        telegraphing: steady,
      };
    }
    case 'dive': {
      let phase: 'approach' | 'loiter' | 'telegraph' | 'dash' = 'approach';
      let speed = spec.speed * placement.speed;
      let dirX = 0;
      let dirY = 1;
      return {
        step: (body, dt, stepEnv) => {
          if (phase === 'approach') {
            body.y += speed * dt;
            if (body.y >= DIVE_APPROACH_SHARE * stepEnv.viewHeight) {
              phase = 'loiter';
            }
          } else if (phase === 'loiter') {
            elapsed += dt;
            const drift = spec.speed * placement.speed * LOITER_DRIFT_SHARE * dt;
            body.x += clamp(stepEnv.playerX - body.x, -drift, drift);
            if (elapsed >= spec.loiter) {
              elapsed = 0;
              phase = 'telegraph';
            }
          } else if (phase === 'telegraph') {
            elapsed += dt;
            const length = Math.hypot(stepEnv.playerX - body.x, stepEnv.playerY - body.y) || 1;
            dirX = (stepEnv.playerX - body.x) / length;
            dirY = (stepEnv.playerY - body.y) / length;
            if (elapsed >= spec.telegraph) {
              phase = 'dash';
            }
          } else {
            speed += spec.acceleration * dt;
            body.x += dirX * speed * dt;
            body.y += dirY * speed * dt;
            return isOffscreen(body, stepEnv) ? 'gone' : 'moving';
          }
          return 'moving';
        },
        telegraphing: () => phase === 'telegraph',
      };
    }
    case 'track-player': {
      let phase: 'descend' | 'track' | 'exit' = 'descend';
      const [dirX, dirY] = EXIT_DIRECTION[spec.exit];
      return {
        step: (body, dt, stepEnv) => {
          const distance = spec.speed * placement.speed * dt;
          if (
            phase === 'descend' &&
            moveToward(body, body.x, spec.height * stepEnv.viewHeight, distance)
          ) {
            phase = 'track';
          } else if (phase === 'track') {
            elapsed += dt;
            const targetX =
              spec.mirrored === true
                ? stepEnv.fieldLeft * 2 + stepEnv.fieldWidth - stepEnv.playerX
                : stepEnv.playerX;
            moveToward(body, targetX, body.y, distance);
            if (elapsed >= spec.duration) {
              phase = 'exit';
            }
          } else if (phase === 'exit') {
            body.x += dirX * distance;
            body.y += dirY * distance;
            return isOffscreen(body, stepEnv) ? 'gone' : 'moving';
          }
          return 'moving';
        },
        telegraphing: steady,
      };
    }
    case 'sine-descent': {
      let originX: number | undefined;
      return {
        step: (body, dt, stepEnv) => {
          originX ??= body.x;
          elapsed += dt;
          body.y += spec.speed * placement.speed * dt;
          const swing = spec.amplitude * stepEnv.fieldWidth;
          const centre = clamp(
            originX,
            stepEnv.fieldLeft + swing,
            stepEnv.fieldLeft + stepEnv.fieldWidth - swing
          );
          body.x = centre + swing * Math.sin((elapsed / spec.period) * 2 * Math.PI);
          return isOffscreen(body, stepEnv) ? 'gone' : 'moving';
        },
        telegraphing: steady,
      };
    }
    case 'cross': {
      const direction = (spec.from === 'left') !== placement.mirror ? 1 : -1;
      return {
        step: (body, dt, stepEnv) => {
          body.x += direction * spec.speed * placement.speed * dt;
          return isOffscreen(body, stepEnv) ? 'gone' : 'moving';
        },
        telegraphing: steady,
      };
    }
    default:
      return assertNever(spec);
  }
}
