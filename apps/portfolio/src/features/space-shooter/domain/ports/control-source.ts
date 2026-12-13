import type { SpecialKind } from '../hangar/loadout';
import type { CheatCode } from '../sim/cheat-code';
import type { WeaponChoice } from '../sim/world';

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

/** What the player did since the last frame, in screen terms. */
export interface ControlSnapshot {
  /** Where the steering finger is, CSS pixels from the surface's top-left corner; none when lifted. */
  readonly touch: ScreenPoint | undefined;
  /** Held movement keys, each axis −1…1. */
  readonly directionX: number;
  readonly directionY: number;
  readonly special: SpecialKind | undefined;
  readonly weapon: WeaponChoice | undefined;
  /** A cheat code the player has just finished typing. */
  readonly cheat: CheatCode | undefined;
  readonly togglePause: boolean;
  /** A touch menu the player swiped open from a screen edge. */
  readonly openMenu: QuickMenu | undefined;
}

/** The touch menus: specials from the left edge, weapons from the bottom one. */
export type QuickMenu = 'specials' | 'weapons';

export interface IControlSource {
  take(): ControlSnapshot;
  dispose(): void;
}
