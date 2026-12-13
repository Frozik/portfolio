/** The window's rectangle on the canvas, in device pixels: it keeps the level's proportion. */
export interface Viewport {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export function fitViewport(
  canvasWidth: number,
  canvasHeight: number,
  viewWidth: number,
  viewHeight: number
): Viewport {
  const scale = Math.min(canvasWidth / viewWidth, canvasHeight / viewHeight);
  const width = Math.max(1, Math.floor(viewWidth * scale));
  const height = Math.max(1, Math.floor(viewHeight * scale));
  return {
    x: Math.floor((canvasWidth - width) / 2),
    y: Math.floor((canvasHeight - height) / 2),
    width,
    height,
  };
}

export function applyViewport(pass: GPURenderPassEncoder, viewport: Viewport): void {
  pass.setViewport(viewport.x, viewport.y, viewport.width, viewport.height, 0, 1);
  pass.setScissorRect(viewport.x, viewport.y, viewport.width, viewport.height);
}
