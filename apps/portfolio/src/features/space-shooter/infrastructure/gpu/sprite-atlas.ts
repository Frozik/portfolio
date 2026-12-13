import { assert } from '@frozik/utils/assert/assert';
import { isNil } from 'lodash-es';

const ATLAS_SIZE = 4096;
/** Texels per field unit: a little above the densest screen, so stamps never look soft. */
const ATLAS_RESOLUTION = 3;
const PADDING = 2;

export type SpritePaint = (ctx: CanvasRenderingContext2D) => void;

/** Where a sprite sits in the atlas (texture coordinates) and how far it reaches from its centre. */
export interface AtlasCell {
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
  readonly extentX: number;
  readonly extentY: number;
}

interface Shelf {
  readonly y: number;
  readonly height: number;
  x: number;
}

/**
 * One texture holding every picture of the sortie. A picture is painted with Canvas 2D the first
 * time it is asked for, copied into a free spot of the atlas, and from then on only stamped by the
 * sprite shader. Painting is the slow part, so it happens once per picture, never per frame.
 */
export class SpriteAtlas {
  readonly texture: GPUTexture;
  private readonly cells = new Map<string, AtlasCell>();
  private readonly shelves: Shelf[] = [];
  private readonly scratch = document.createElement('canvas');
  private readonly scratchContext: CanvasRenderingContext2D;

  constructor(private readonly device: GPUDevice) {
    this.texture = device.createTexture({
      size: [ATLAS_SIZE, ATLAS_SIZE],
      format: 'rgba8unorm',
      usage:
        GPUTextureUsage.TEXTURE_BINDING |
        GPUTextureUsage.COPY_DST |
        GPUTextureUsage.RENDER_ATTACHMENT,
    });
    const ctx = this.scratch.getContext('2d', { willReadFrequently: false });
    assert(!isNil(ctx), 'the atlas needs a 2D context to paint into');
    this.scratchContext = ctx;
  }

  /** The cell of `key`, painting it now if this is the first time it is needed. */
  cell(key: string, extentX: number, extentY: number, paint: SpritePaint): AtlasCell {
    return this.cells.get(key) ?? this.bake(key, extentX, extentY, paint);
  }

  dispose(): void {
    this.texture.destroy();
  }

  private bake(key: string, extentX: number, extentY: number, paint: SpritePaint): AtlasCell {
    const width = Math.ceil(extentX * 2 * ATLAS_RESOLUTION);
    const height = Math.ceil(extentY * 2 * ATLAS_RESOLUTION);
    const [x, y] = this.allocate(width + PADDING * 2, height + PADDING * 2);
    const { scratch, scratchContext: ctx } = this;
    scratch.width = width;
    scratch.height = height;
    ctx.setTransform(ATLAS_RESOLUTION, 0, 0, ATLAS_RESOLUTION, width / 2, height / 2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    paint(ctx);
    this.device.queue.copyExternalImageToTexture(
      { source: scratch },
      { texture: this.texture, origin: [x + PADDING, y + PADDING], premultipliedAlpha: true },
      [width, height]
    );
    const cell: AtlasCell = {
      u0: (x + PADDING) / ATLAS_SIZE,
      v0: (y + PADDING) / ATLAS_SIZE,
      u1: (x + PADDING + width) / ATLAS_SIZE,
      v1: (y + PADDING + height) / ATLAS_SIZE,
      extentX,
      extentY,
    };
    this.cells.set(key, cell);
    return cell;
  }

  /**
   * Forgets every picture so the atlas can be filled again; they are painted anew as they are
   * asked for. Pictures already stamped this frame may show the newcomer for one frame.
   */
  private flush(): void {
    this.cells.clear();
    this.shelves.length = 0;
  }

  private allocate(width: number, height: number): readonly [number, number] {
    const shelf = this.shelves.find(
      candidate => candidate.height >= height && ATLAS_SIZE - candidate.x >= width
    );
    if (!isNil(shelf)) {
      const x = shelf.x;
      shelf.x += width;
      return [x, shelf.y];
    }
    const last = this.shelves.at(-1);
    const y = isNil(last) ? 0 : last.y + last.height;
    if (y + height > ATLAS_SIZE) {
      assert(!isNil(last), 'a sprite is larger than the whole atlas');
      this.flush();
      return this.allocate(width, height);
    }
    this.shelves.push({ y, height, x: width });
    return [0, y];
  }
}
