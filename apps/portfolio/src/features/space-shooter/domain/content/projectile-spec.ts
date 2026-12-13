import type { DurationSeconds, FieldUnits } from '../units';

export type ProjectileTint =
  | 'enemy'
  | 'ion'
  | 'elite'
  | 'amber'
  | 'blue'
  | 'red'
  | 'frost'
  | 'green'
  | 'violet';

export interface ProjectileSpec {
  readonly shape:
    | 'orb'
    | 'needle'
    | 'mine'
    | 'plasma'
    | 'rocket'
    | 'clot'
    | 'shard'
    | 'bolt'
    | 'shell'
    | 'emp';
  readonly radius: FieldUnits;
  /** Field units per second. */
  readonly speed: number;
  readonly damage: number;
  readonly tint: ProjectileTint;
  /**
   * Radians per second a homing projectile may turn towards the player, for as long as the level's
   * `homingSeconds` allows.
   */
  readonly homing?: number;
  /** Mines, mortar shells and amber shards burst when this runs out. */
  readonly fuse?: DurationSeconds;
  /** A gravity well: it drags the ship towards itself, harder the closer it is. */
  readonly pull?: { readonly radius: FieldUnits; readonly strength: number };
  /** Seconds a hit slows the ship to half speed: frost. */
  readonly chill?: DurationSeconds;
  /** An EMP charge: when its fuse runs out it bursts into a ring that numbs the ship's controls. */
  readonly emp?: { readonly radius: FieldUnits; readonly stun: DurationSeconds };
  /** What a burst leaves behind. */
  readonly burst?: {
    readonly projectile: 'orb-small' | 'splinter' | 'grit' | 'ion-spark' | 'ember' | 'spore-mote';
    readonly count: number;
  };
}
