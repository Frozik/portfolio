import type { Screen } from './SpaceShooterStore';

type ScreenKind = Screen['kind'];

/** How the browser history follows a change of screen. */
type HistoryStep = 'push' | 'replace' | 'back' | 'none';

/**
 * The map is the game's home: every other screen sits one history entry above it. Leaving the map
 * pushes that entry, moving between other screens replaces it, and returning to the map steps
 * back — so the browser's Back from any screen lands on the map, and from the map leaves the game.
 */
export function historyStep(from: ScreenKind, to: ScreenKind): HistoryStep {
  if (from === to) {
    return 'none';
  }
  if (from === 'map') {
    return 'push';
  }
  return to === 'map' ? 'back' : 'replace';
}

/** The address search parameter that names a screen; the map has none. */
export const SCREEN_PARAM = 'screen';

export function screenParamOf(kind: ScreenKind): string | undefined {
  return kind === 'map' ? undefined : kind;
}
