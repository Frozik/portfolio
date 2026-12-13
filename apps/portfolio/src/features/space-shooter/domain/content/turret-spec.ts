import type { FieldUnits } from '../units';
import type { WeaponSpec } from './weapon';

export interface TurretSpec {
  readonly hp: number;
  readonly credits: number;
  /** Degrees per second the gun head may turn towards its aim. */
  readonly turnRate: number;
  readonly headRadius: FieldUnits;
  readonly weapons: readonly WeaponSpec[];
}
