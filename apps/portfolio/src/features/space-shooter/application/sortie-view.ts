import type { IControlSource } from '../domain/ports/control-source';
import type { SimEvent, World } from '../domain/sim/world';

/** What draws a sortie on a canvas; the shell picks the implementation. */
export interface ISortieView {
  readonly unitsPerPixel: number;
  draw(world: World, events: readonly SimEvent[], dt: number, time: number): void;
  dispose(): void;
}

export interface SortieAdapters {
  /** `onFailure` fires when the canvas cannot be drawn on at all (no WebGPU). */
  readonly createView: (
    canvas: HTMLCanvasElement,
    onFailure: (error: unknown) => void
  ) => ISortieView;
  readonly createControls: (surface: HTMLElement) => IControlSource;
}
