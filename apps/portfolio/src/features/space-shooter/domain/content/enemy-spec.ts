import type { FieldUnits } from '../units';
import type { DropTableId } from './drop-tables';
import type { MovementId } from './movements';
import type { WeaponSpec } from './weapon';

export interface EnemySpec {
  readonly hp: number;
  readonly radius: FieldUnits;
  readonly credits: number;
  /** Used when a wave does not set its own. */
  readonly movement: MovementId;
  /** Several guns, each with its own projectile and rhythm. */
  readonly weapons: readonly WeaponSpec[];
  readonly drops: DropTableId;
  /** Share of damage the front plating absorbs from shots coming from below. */
  readonly frontArmor?: number;
  /** Mends the ships around it: health per second to each within the radius. */
  readonly repairs?: { readonly radius: FieldUnits; readonly perSecond: number };
  /** It blends into the ground while it keeps still, like the Chameleon. */
  readonly hides?: boolean;
  /** What it breaks into when it is shot down; the pieces dive at the player. */
  readonly splitsInto?: { readonly enemy: string; readonly count: number };
  /** Carries a power boost for certain and glows to say so. */
  readonly carrier?: boolean;
}
