import type { DurationSeconds, FieldUnits, NormalizedPoint } from '../units';

/** How far down the window a diver comes before it stops to pick its moment. */
export const DIVE_APPROACH_SHARE = 0.12;

type ExitSide = 'up' | 'down' | 'left' | 'right';

/** How an air unit moves once launched. Speeds are field units per second. */
export type MovementSpec =
  | {
      readonly kind: 'path';
      readonly points: readonly NormalizedPoint[];
      readonly duration: DurationSeconds;
    }
  | {
      readonly kind: 'hover';
      readonly enter: NormalizedPoint;
      readonly hold: DurationSeconds;
      readonly exit: ExitSide;
      readonly speed: number;
    }
  | {
      readonly kind: 'dive';
      readonly from: NormalizedPoint;
      /** Hangs at the top of the window, drifting after the player, before it locks on. */
      readonly loiter: DurationSeconds;
      /** Holds still and flashes while it locks on to where the player is. */
      readonly telegraph: DurationSeconds;
      readonly speed: number;
      readonly acceleration: number;
    }
  | {
      readonly kind: 'track-player';
      readonly height: number;
      readonly speed: number;
      readonly duration: DurationSeconds;
      readonly exit: ExitSide;
      /** Follows the player's mirror image across the field instead of the player. */
      readonly mirrored?: boolean;
    }
  | {
      readonly kind: 'sine-descent';
      readonly amplitude: number;
      readonly period: DurationSeconds;
      readonly speed: number;
    }
  | {
      readonly kind: 'cross';
      readonly from: 'left' | 'right';
      readonly height: number;
      readonly speed: number;
    };

const MOVEMENTS_BY_ID = {
  'swoop-left': {
    kind: 'path',
    points: [
      [0.15, -0.05],
      [0.3, 0.35],
      [0.6, 0.45],
      [0.85, 0.2],
      [1.05, -0.05],
    ],
    duration: 10,
  },
  zigzag: {
    kind: 'path',
    points: [
      [0.2, -0.05],
      [0.8, 0.2],
      [0.2, 0.45],
      [0.8, 0.7],
      [0.5, 1.1],
    ],
    duration: 11,
  },
  'spiral-in': {
    kind: 'path',
    points: [
      [-0.05, 0.1],
      [0.5, 0.05],
      [0.8, 0.3],
      [0.5, 0.5],
      [0.3, 0.3],
      [0.5, -0.05],
    ],
    duration: 10,
  },
  /** A flock swings in from one side, dips to mid-window and climbs out the other. */
  'arc-sweep': {
    kind: 'path',
    points: [
      [-0.05, 0.08],
      [0.25, 0.38],
      [0.5, 0.48],
      [0.75, 0.38],
      [1.05, 0.08],
    ],
    duration: 10,
  },
  /** Spirals once round the upper window and leaves down the bottom. */
  swirl: {
    kind: 'path',
    points: [
      [0.5, -0.05],
      [0.78, 0.22],
      [0.5, 0.42],
      [0.22, 0.22],
      [0.5, 0.12],
      [0.72, 0.5],
      [0.5, 1.1],
    ],
    duration: 12,
  },
  /** A snaking line down the window. */
  snake: {
    kind: 'path',
    points: [
      [0.85, -0.05],
      [0.2, 0.2],
      [0.8, 0.45],
      [0.2, 0.7],
      [0.6, 1.1],
    ],
    duration: 11,
  },
  /** Cuts in from the right, loops in front of the ship and leaves to the left. */
  'flank-loop': {
    kind: 'path',
    points: [
      [1.05, 0.3],
      [0.6, 0.15],
      [0.38, 0.38],
      [0.62, 0.52],
      [-0.05, 0.4],
    ],
    duration: 10,
  },
  'drop-hover-leave': { kind: 'hover', enter: [0.5, 0.22], hold: 7, exit: 'up', speed: 90 },
  'slow-descent': { kind: 'sine-descent', amplitude: 0, period: 1, speed: 28 },
  'weave-descent': { kind: 'sine-descent', amplitude: 0.12, period: 3, speed: 32 },
  tumble: { kind: 'sine-descent', amplitude: 0.18, period: 3.2, speed: 52 },
  skim: { kind: 'sine-descent', amplitude: 0.3, period: 2.6, speed: 42 },
  'dive-at-player': {
    kind: 'dive',
    from: [0.5, -0.05],
    loiter: 7.5,
    telegraph: 0.5,
    speed: 120,
    acceleration: 420,
  },
  'cross-screen': { kind: 'cross', from: 'left', height: 0.25, speed: 36 },
  shadow: { kind: 'track-player', height: 0.18, speed: 90, duration: 9, exit: 'up' },
  'close-in': { kind: 'track-player', height: 0.5, speed: 85, duration: 8, exit: 'up' },
  echo: {
    kind: 'track-player',
    height: 0.3,
    speed: 110,
    duration: 10,
    exit: 'up',
    mirrored: true,
  },
} as const satisfies Record<string, MovementSpec>;

export type MovementId = keyof typeof MOVEMENTS_BY_ID;

export const MOVEMENTS: Readonly<Record<MovementId, MovementSpec>> = MOVEMENTS_BY_ID;

/** A catalogue movement placed for one wave: mirrored, shifted or sped up. */
export interface MovementRef {
  readonly id: MovementId;
  readonly mirror?: boolean;
  readonly offsetX?: FieldUnits;
  readonly speed?: number;
}
