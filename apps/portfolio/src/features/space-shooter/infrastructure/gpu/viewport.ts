/**
 * Where the level's window lands on the canvas, in device pixels. The window keeps its proportion
 * and is centred; on a canvas taller than the window the world goes on above and below it instead
 * of black bars, so `top` and `height` give the world rows the drawn rectangle spans.
 */
export interface Viewport {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly top: number;
  readonly worldHeight: number;
}

export function fitViewport(
  canvasWidth: number,
  canvasHeight: number,
  viewWidth: number,
  viewHeight: number
): Viewport {
  const scale = Math.min(canvasWidth / viewWidth, canvasHeight / viewHeight);
  const width = Math.max(1, Math.floor(viewWidth * scale));
  const worldHeight = canvasHeight / scale;
  return {
    x: Math.floor((canvasWidth - width) / 2),
    y: 0,
    width,
    height: canvasHeight,
    top: (viewHeight - worldHeight) / 2,
    worldHeight,
  };
}

export function applyViewport(pass: GPURenderPassEncoder, viewport: Viewport): void {
  pass.setViewport(viewport.x, viewport.y, viewport.width, viewport.height, 0, 1);
  pass.setScissorRect(viewport.x, viewport.y, viewport.width, viewport.height);
}
