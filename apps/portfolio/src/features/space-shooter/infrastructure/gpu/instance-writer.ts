import { heading } from '../render/shot-art';
import type { AtlasCell } from './sprite-atlas';

const INSTANCE_FLOATS = 16;
export const INSTANCE_BYTES = INSTANCE_FLOATS * Float32Array.BYTES_PER_ELEMENT;
const INITIAL_CAPACITY = 4096;

/** Rocks are baked at this radius and scaled to their own. */
export const ROCK_BAKE_RADIUS = 32;

/** How the sprite shader fills a quad; the numbers match the shader's. */
const MODE = { texture: 0, ring: 1, rock: 2, dot: 3 } as const;
type Mode = (typeof MODE)[keyof typeof MODE];

export type Blend = 'alpha' | 'add';

/** A run of instances drawn with one blend mode, in the order they were written. */
export interface InstanceBatch {
  readonly blend: Blend;
  readonly first: number;
  count: number;
}

export interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

const WHITE: Rgb = { r: 1, g: 1, b: 1 };

export interface StampOptions {
  readonly rotation?: number;
  /** Uniform size factor over the cell's own extent. */
  readonly scale?: number;
  /** Separate size factors, for stretched sprites such as beams. */
  readonly scaleX?: number;
  readonly scaleY?: number;
  readonly alpha?: number;
  readonly tint?: Rgb;
  /** 0..1 — how bright the hit flash makes it. */
  readonly flash?: number;
}

/**
 * The frame's whole scene as one array of sprite instances — positions, turns, atlas cells,
 * colours — split into runs by blend mode. It is the only thing uploaded to the GPU per frame.
 */
export class InstanceWriter {
  private data = new Float32Array(INITIAL_CAPACITY * INSTANCE_FLOATS);
  private size = 0;
  private readonly runs: InstanceBatch[] = [];
  private blend: Blend = 'alpha';

  get count(): number {
    return this.size;
  }

  get floats(): Float32Array {
    return this.data;
  }

  get batches(): readonly InstanceBatch[] {
    return this.runs;
  }

  reset(): void {
    this.size = 0;
    this.runs.length = 0;
    this.blend = 'alpha';
  }

  setBlend(blend: Blend): void {
    this.blend = blend;
  }

  stamp(cell: AtlasCell, x: number, y: number, options: StampOptions = {}): void {
    const scale = options.scale ?? 1;
    const tint = options.tint ?? WHITE;
    this.write(
      x,
      y,
      cell.extentX * scale * (options.scaleX ?? 1),
      cell.extentY * scale * (options.scaleY ?? 1),
      options.rotation ?? 0,
      MODE.texture,
      cell,
      tint,
      options.alpha ?? 1,
      options.flash ?? 0,
      0
    );
  }

  /** A rock: the cell turns with it, the shading stays lit from the top left. */
  rock(
    cell: AtlasCell,
    x: number,
    y: number,
    radius: number,
    rotation: number,
    flash: number
  ): void {
    const scale = radius / ROCK_BAKE_RADIUS;
    this.write(
      x,
      y,
      cell.extentX * scale,
      cell.extentY * scale,
      rotation,
      MODE.rock,
      cell,
      WHITE,
      1,
      flash,
      radius
    );
  }

  /** A glowing ring; `sweep` below 1 draws only that share of it, clockwise from the top. */
  /** A beam slice stretched from one point to another; `widthScale` widens it. */
  stretch(
    cell: AtlasCell,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    alpha: number,
    widthScale: number
  ): void {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const length = Math.hypot(dx, dy);
    if (length <= 0) {
      return;
    }
    this.stamp(cell, (fromX + toX) / 2, (fromY + toY) / 2, {
      rotation: heading(dx, dy),
      scaleX: widthScale,
      scaleY: length / 2 / cell.extentY,
      alpha,
    });
  }

  /**
   * A glowing ring, or the arc of it that runs clockwise from `start` for `sweep` of a turn; both
   * are shares of a turn from straight up.
   */
  ring(
    x: number,
    y: number,
    radius: number,
    thickness: number,
    tint: Rgb,
    alpha: number,
    sweep = 1,
    start = 0
  ): void {
    const reach = radius + thickness * 6;
    const arc = { u0: start, v0: 0, u1: start, v1: 0, extentX: 0, extentY: 0 };
    this.write(x, y, reach, reach, sweep, MODE.ring, arc, tint, alpha, radius, thickness);
  }

  dot(x: number, y: number, radius: number, tint: Rgb, alpha: number): void {
    this.write(x, y, radius, radius, 0, MODE.dot, undefined, tint, alpha, radius, 0);
  }

  private write(
    x: number,
    y: number,
    halfX: number,
    halfY: number,
    rotation: number,
    mode: Mode,
    cell: AtlasCell | undefined,
    tint: Rgb,
    alpha: number,
    extraA: number,
    extraB: number
  ): void {
    if (alpha <= 0) {
      return;
    }
    this.reserve();
    const offset = this.size * INSTANCE_FLOATS;
    const { data } = this;
    data[offset] = x;
    data[offset + 1] = y;
    data[offset + 2] = halfX;
    data[offset + 3] = halfY;
    data[offset + 4] = rotation;
    data[offset + 5] = mode;
    data[offset + 6] = cell?.u0 ?? 0;
    data[offset + 7] = cell?.v0 ?? 0;
    data[offset + 8] = cell?.u1 ?? 0;
    data[offset + 9] = cell?.v1 ?? 0;
    data[offset + 10] = tint.r;
    data[offset + 11] = tint.g;
    data[offset + 12] = tint.b;
    data[offset + 13] = alpha;
    data[offset + 14] = extraA;
    data[offset + 15] = extraB;
    const last = this.runs.at(-1);
    if (last?.blend === this.blend) {
      last.count += 1;
    } else {
      this.runs.push({ blend: this.blend, first: this.size, count: 1 });
    }
    this.size += 1;
  }

  private reserve(): void {
    if ((this.size + 1) * INSTANCE_FLOATS <= this.data.length) {
      return;
    }
    const grown = new Float32Array(this.data.length * 2);
    grown.set(this.data);
    this.data = grown;
  }
}
