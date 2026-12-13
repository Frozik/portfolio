/**
 * Device pixels per CSS pixel of a canvas, read from the box the browser
 * actually measured. `window.devicePixelRatio` can disagree with that box —
 * Chrome's device emulation reports the box at the host screen's ratio — and a
 * mismatched pair puts every screen-to-world mapping off by their quotient.
 */
export function canvasPixelRatio(
  devicePixelWidth: number,
  cssWidth: number,
  fallbackRatio: number
): number {
  return cssWidth > 0 ? devicePixelWidth / cssWidth : fallbackRatio;
}
