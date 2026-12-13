import type { DurationSeconds, FieldUnits } from '../units';
import type { FrontWeaponKind } from './front-weapons';

export type SpecialKind = 'shield' | 'missiles' | 'ring';

export const MAX_SPECIAL_POWER = 5;

export interface OwnedWeapon {
  readonly kind: FrontWeaponKind;
  readonly level: number;
}

/** Everything the ship brings into a sortie, derived from what the pilot owns. */
export interface Loadout {
  readonly hull: number;
  readonly barrier: number;
  /** Field units per second. */
  readonly speed: number;
  readonly magnetRadius: FieldUnits;
  /** The weapon the ship takes off with. */
  readonly front: OwnedWeapon;
  /** Every bought front weapon, in catalogue order; the pilot switches between them in flight. */
  readonly arsenal: readonly OwnedWeapon[];
  readonly charges: Readonly<Record<SpecialKind, number>>;
  readonly shieldDuration: DurationSeconds;
  /** Damage of one homing missile. */
  readonly missileDamage: number;
  /** Round shots the ring throws out on every side. */
  readonly ringShots: number;
}
