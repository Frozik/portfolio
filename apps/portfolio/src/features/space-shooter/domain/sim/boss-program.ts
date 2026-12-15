import { assertNever } from '@frozik/utils/assert/assertNever';

import { type BossMove, moveDuration } from '../bosses/boss-definition';
import { type Motion, type MotionEnv, moveToward, type Position, toView } from './motion';

/** What a boss program shows besides the position: when it can be hurt, seen and where it faces. */
interface ProgramPose {
  /** The move leaves the boss open to damage — the moment after a ram, a strike from a warp. */
  readonly shielded: boolean;
  /** The boss hides in the ground's colours and holds its fire; it drops the disguise to attack. */
  readonly camouflaged: boolean;
  /** 1 when fully there, 0 while gone in a warp. */
  readonly visibility: number;
  /** Where a warp will bring the boss out, while the player is warned of it. */
  readonly aim: { readonly x: number; readonly y: number } | undefined;
  /** Radians the nose turns from straight down: towards a dash, or at the player. */
  readonly heading: number;
  /** How far the hull parts have slid apart. */
  readonly split: number;
  /** The hull is fully open, so whatever is inside it is in the fight. */
  readonly opened: boolean;
}

export interface ProgramMotion extends Motion {
  pose(): ProgramPose;
}

const TURN_RATE = 6;
/**
 * A warp never brings the boss out closer than this to the window's top or bottom, and a boss
 * shadowing the player first comes down past the top of it.
 */
const WARP_BAND = { top: 0.12, bottom: 0.78 } as const;
const STILL = { x: 0, y: 1 } as const;
/** Seconds before its last camouflaged move ends that the boss drops its disguise to attack. */
const REVEAL_SECONDS = 0.8;

const headingOf = (dx: number, dy: number): number => -Math.atan2(dx, dy);
const clamp = (value: number, low: number, high: number): number =>
  Math.min(Math.max(value, low), high);

/** Where a warp brings the boss out: beside the player, on the side with more room. */
function warpPoint(
  move: Extract<BossMove, { kind: 'warp' }>,
  env: MotionEnv
): { x: number; y: number } {
  const middle = env.fieldLeft + env.fieldWidth / 2;
  const side = env.playerX > middle ? -1 : 1;
  return {
    x: clamp(env.playerX + side * move.offset.x, env.fieldLeft, env.fieldLeft + env.fieldWidth),
    y: clamp(
      env.playerY + move.offset.y,
      env.viewHeight * WARP_BAND.top,
      env.viewHeight * WARP_BAND.bottom
    ),
  };
}

/** How fast a boss that holds its height comes down into the window when it starts above it. */
const ENTRY_SPEED = 120;

/** A strafe, a hold or a split keeps its height, so a boss above the window first comes down into it. */
function settleIntoView(move: BossMove, body: Position, env: MotionEnv, dt: number): void {
  const keepsHeight = move.kind === 'strafe' || move.kind === 'hold' || move.kind === 'split';
  const top = env.viewHeight * WARP_BAND.top;
  if (keepsHeight && body.y < top) {
    body.y = Math.min(top, body.y + ENTRY_SPEED * dt);
  }
}

/** A looping boss program: glides, strafes, shadows the player, rams him and warps beside him. */
export function createProgramMotion(
  moves: readonly BossMove[],
  options: {
    readonly facesPlayer?: boolean;
    readonly heading?: number;
    /** Whether a split would bare anything; with nothing left inside the split is skipped. */
    readonly canSplit?: () => boolean;
  } = {}
): ProgramMotion {
  let index = 0;
  let elapsed = 0;
  let startX = 0;
  let startY = 0;
  let speed = 0;
  let direction: { x: number; y: number } = STILL;
  let heading = options.heading ?? 0;
  let aim: { x: number; y: number } | undefined;
  let started = false;

  const begin = (body: Position): void => {
    startX = body.x;
    startY = body.y;
    speed = 0;
    elapsed = 0;
    aim = undefined;
    started = true;
  };

  const splitOf = (move: BossMove): number => {
    if (move.kind !== 'split' || !started) {
      return 0;
    }
    const share = Math.min(elapsed / move.open, (move.duration - elapsed) / move.open, 1);
    return Math.max(0, share) * move.width;
  };

  /** Where the nose points when no move says otherwise: down the screen, or at the player. */
  const restingHeading = (body: Position, env: MotionEnv): number =>
    options.facesPlayer === true ? headingOf(env.playerX - body.x, env.playerY - body.y) : 0;

  const turn = (move: BossMove, body: Position, env: MotionEnv, dt: number): void => {
    const target =
      move.kind === 'dash' ? headingOf(direction.x, direction.y) : restingHeading(body, env);
    const delta = Math.atan2(Math.sin(target - heading), Math.cos(target - heading));
    heading += delta * Math.min(1, dt * TURN_RATE);
  };

  const warp = (
    move: Extract<BossMove, { kind: 'warp' }>,
    body: Position,
    env: MotionEnv
  ): void => {
    if (elapsed < move.fade) {
      return;
    }
    aim ??= warpPoint(move, env);
    body.x = aim.x;
    body.y = aim.y;
  };

  return {
    step: (body, dt, env) => {
      const move = moves[index];
      if (!started) {
        if (move.kind === 'split' && options.canSplit?.() === false) {
          index = (index + 1) % moves.length;
          return 'moving';
        }
        begin(body);
      }
      elapsed += dt;
      switch (move.kind) {
        case 'glide': {
          const share = Math.min(elapsed / move.duration, 1);
          const eased = share * share * (3 - 2 * share);
          const target = toView(move.to, { mirror: false, offsetX: 0, speed: 1 }, env);
          body.x = startX + (target.x - startX) * eased;
          body.y = startY + (target.y - startY) * eased;
          break;
        }
        case 'strafe':
          body.x =
            startX +
            move.amplitude * env.fieldWidth * Math.sin((elapsed / move.period) * 2 * Math.PI);
          break;
        case 'track-player':
          moveToward(
            body,
            env.playerX,
            Math.max(body.y, env.viewHeight * WARP_BAND.top),
            move.speed * dt
          );
          break;
        case 'dash':
          if (elapsed < move.telegraph) {
            const length = Math.hypot(env.playerX - body.x, env.playerY - body.y) || 1;
            direction = { x: (env.playerX - body.x) / length, y: (env.playerY - body.y) / length };
          } else {
            speed = Math.min(speed + move.acceleration * dt, move.maxSpeed);
            body.x = clamp(
              body.x + direction.x * speed * dt,
              env.fieldLeft,
              env.fieldLeft + env.fieldWidth
            );
            body.y = clamp(body.y + direction.y * speed * dt, 0, env.viewHeight * 0.85);
          }
          break;
        case 'warp':
          warp(move, body, env);
          break;
        case 'split':
        case 'hold':
          break;
        default:
          assertNever(move);
      }
      settleIntoView(move, body, env, dt);
      turn(move, body, env, dt);
      if (elapsed >= moveDuration(move)) {
        index = (index + 1) % moves.length;
        started = false;
      }
      return 'moving';
    },
    telegraphing: () => {
      const move = moves[index];
      return move.kind === 'dash' && started && elapsed < move.telegraph;
    },
    pose: () => {
      const move = moves[index];
      const shielded = move.shielded === true;
      const staysHidden = moves[(index + 1) % moves.length].camouflaged === true;
      const camouflaged =
        move.camouflaged === true &&
        (staysHidden || moveDuration(move) - (started ? elapsed : 0) > REVEAL_SECONDS);
      const split = splitOf(move);
      const opened = move.kind === 'split' && split >= move.width;
      if (move.kind !== 'warp' || !started) {
        return { shielded, camouflaged, visibility: 1, aim: undefined, heading, split, opened };
      }
      const fadeIn = elapsed - move.fade - move.aim;
      const visibility =
        elapsed < move.fade
          ? 1 - elapsed / move.fade
          : fadeIn > 0
            ? Math.min(1, fadeIn / move.fade)
            : 0;
      return { shielded, camouflaged, visibility, aim, heading, split: 0, opened: false };
    },
  };
}
