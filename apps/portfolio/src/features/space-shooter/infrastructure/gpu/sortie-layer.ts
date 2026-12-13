import type { FrameState, RenderLayer } from '@frozik/utils/webgpu/renderLayer';

import type { SpriteDrawer } from './sprite-drawer';
import type { TerrainDrawer } from './terrain-drawer';
import { applyViewport, type Viewport } from './viewport';

const BACKDROP: GPUColor = { r: 0.008, g: 0.016, b: 0.035, a: 1 };

/**
 * The whole sortie in a single render pass — the ground, then the sprites over it — so the frame
 * is cleared and stored once; a second pass would read and write every pixel again.
 */
export class SortieLayer implements RenderLayer {
  constructor(
    private readonly terrain: TerrainDrawer,
    private readonly sprites: SpriteDrawer,
    private readonly viewport: () => Viewport
  ) {}

  update(): void {
    this.sprites.upload();
  }

  render(encoder: GPUCommandEncoder, canvasView: GPUTextureView, _state: FrameState): void {
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        { view: canvasView, clearValue: BACKDROP, loadOp: 'clear', storeOp: 'store' },
      ],
    });
    applyViewport(pass, this.viewport());
    this.terrain.encode(pass);
    this.sprites.encode(pass);
    pass.end();
  }

  dispose(): void {
    this.terrain.dispose();
    this.sprites.dispose();
  }
}
