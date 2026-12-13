import { useMediaQuery } from 'usehooks-ts';

/**
 * Whether the player has a mouse and a keyboard (a fine pointer that can hover) rather than a
 * touch screen; the HUD names keys only then.
 */
export function useKeyboardInput(): boolean {
  return useMediaQuery('(hover: hover) and (pointer: fine)');
}
