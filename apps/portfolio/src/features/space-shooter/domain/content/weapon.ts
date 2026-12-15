import type { DurationSeconds, FieldUnits } from '../units';
import type { FirePatternId } from './fire-patterns';

/**
 * A gun's own take on its projectiles, over the catalogue's: damage and speed as multipliers, and
 * how long its rockets home in, in place of the level's time.
 */
export interface ShotTuning {
  readonly damage?: number;
  readonly speed?: number;
  readonly homingSeconds?: DurationSeconds;
}

/** Whether every multiplier is positive and the homing time is not negative. */
export function isTuningValid(tuning: ShotTuning): boolean {
  return (tuning.damage ?? 1) > 0 && (tuning.speed ?? 1) > 0 && (tuning.homingSeconds ?? 0) >= 0;
}

/** One gun on a ship, turret or boss part: what it fires, how often, and from where. */
export interface WeaponSpec {
  readonly pattern: FirePatternId;
  readonly every: DurationSeconds;
  /** From the moment the carrier appears (or its phase starts) to the first volley. */
  readonly delay: DurationSeconds;
  /**
   * The pattern fired `count` times in quick succession, `interval` seconds apart; each volley
   * is a volley of its own, from where the gun is then and aimed anew.
   */
  readonly salvo?: { readonly count: number; readonly interval: DurationSeconds };
  /** Muzzle offset from the carrier's centre; +y points down the screen. */
  readonly muzzle?: { readonly x: FieldUnits; readonly y: FieldUnits };
  readonly tuning?: ShotTuning;
}
