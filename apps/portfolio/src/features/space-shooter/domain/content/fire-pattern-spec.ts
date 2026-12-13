import type { DurationSeconds, FieldUnits } from '../units';
import type { ProjectileId } from './projectiles';

/** Where a volley points: at the player as he is now, straight down, a fixed angle, or a turning one. */
export type Aim =
  | { readonly kind: 'player' }
  | { readonly kind: 'down' }
  | { readonly kind: 'angle'; readonly degrees: number }
  | { readonly kind: 'rotating'; readonly degreesPerVolley: number };

export type BeamTint =
  | 'laser'
  | 'rail'
  | 'red'
  | 'torch'
  | 'arc'
  | 'ion'
  | 'cryo'
  | 'flame'
  | 'acid'
  | 'void';

interface Telegraphed {
  /** The warning before the first shot: the muzzle charges, a beam shows its line. */
  readonly telegraph: DurationSeconds;
}

export type FirePattern = Telegraphed &
  (
    | {
        readonly kind: 'burst';
        readonly projectile: ProjectileId;
        readonly aim: Aim;
        readonly shots: number;
        readonly interval: DurationSeconds;
      }
    | {
        readonly kind: 'spread';
        readonly projectile: ProjectileId;
        readonly aim: Aim;
        readonly count: number;
        readonly arcDegrees: number;
      }
    | {
        readonly kind: 'ring';
        readonly projectile: ProjectileId;
        readonly count: number;
        readonly phaseStepDegrees: number;
      }
    | {
        readonly kind: 'spiral';
        readonly projectile: ProjectileId;
        readonly arms: number;
        readonly stepDegrees: number;
        readonly shots: number;
        readonly interval: DurationSeconds;
      }
    | { readonly kind: 'drop'; readonly projectile: ProjectileId }
    | {
        /**
         * Arcs of force spreading from the gun one behind another, like the bars of a signal
         * icon; `aim` points their middle.
         */
        readonly kind: 'wave';
        readonly aim: Aim;
        readonly count: number;
        /** How far each arc trails the one before it. */
        readonly spacing: FieldUnits;
        readonly speed: number;
        readonly width: FieldUnits;
        readonly arcDegrees: number;
        /** Per arc. */
        readonly damage: number;
        /** How far it spreads before it fades. */
        readonly reach: FieldUnits;
      }
    | {
        readonly kind: 'beam';
        readonly aim: Aim;
        /** The beam's colour; the red of the fleet's lasers unless said otherwise. */
        readonly tint?: BeamTint;
        readonly width: FieldUnits;
        readonly duration: DurationSeconds;
        readonly sweepDegrees: number;
        readonly damagePerSecond: number;
      }
  );
