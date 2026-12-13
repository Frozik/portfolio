import type { LevelDefinition } from '../../domain/level/level-definition';
import type { SurfaceTextures } from './surface-textures';
import terrainShaderSource from './terrain.wgsl?raw';
import type { ViewUniforms } from './view-uniforms';

const MAX_SEGMENTS = 12;
const HEADER_WORDS = 4;
const SEGMENT_FLOATS = 8;
const TERRAIN_BYTES = (HEADER_WORDS + MAX_SEGMENTS * SEGMENT_FLOATS) * 4;

/** The ground under the playfield as one full-window triangle: stars, planet surfaces, seams. */
export class TerrainDrawer {
  private readonly pipeline: GPURenderPipeline;
  private readonly terrainBuffer: GPUBuffer;
  private readonly bindGroup: GPUBindGroup;

  constructor(
    private readonly device: GPUDevice,
    format: GPUTextureFormat,
    viewUniforms: ViewUniforms,
    private readonly surfaces: SurfaceTextures
  ) {
    const module = device.createShaderModule({ code: terrainShaderSource });
    this.pipeline = device.createRenderPipeline({
      layout: 'auto',
      vertex: { module, entryPoint: 'vertexMain' },
      fragment: { module, entryPoint: 'fragmentMain', targets: [{ format }] },
      primitive: { topology: 'triangle-list' },
    });
    this.terrainBuffer = device.createBuffer({
      size: TERRAIN_BYTES,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    this.bindGroup = device.createBindGroup({
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: viewUniforms.buffer } },
        { binding: 1, resource: { buffer: this.terrainBuffer } },
        { binding: 2, resource: surfaces.texture.createView({ dimension: '2d-array' }) },
        {
          binding: 3,
          resource: device.createSampler({
            addressModeU: 'repeat',
            addressModeV: 'repeat',
            magFilter: 'linear',
            minFilter: 'linear',
          }),
        },
      ],
    });
  }

  /** Uploads the level's territories once; the shader finds the one under each pixel itself. */
  setLevel(level: LevelDefinition): void {
    const words = new ArrayBuffer(TERRAIN_BYTES);
    const header = new Uint32Array(words, 0, HEADER_WORDS);
    const segments = new Float32Array(words, HEADER_WORDS * 4);
    const territories = level.terrain.slice(0, MAX_SEGMENTS);
    header[0] = territories.length;
    header[1] = this.surfaces.glowLayer;
    territories.forEach((segment, index) => {
      const look = this.surfaces.lookOf(segment.theme);
      segments.set(
        [segment.from, segment.to, look.layer, look.flags, look.tile, ...look.tint],
        index * SEGMENT_FLOATS
      );
    });
    this.device.queue.writeBuffer(this.terrainBuffer, 0, words);
  }

  encode(pass: GPURenderPassEncoder): void {
    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, this.bindGroup);
    pass.draw(3);
  }

  dispose(): void {
    this.terrainBuffer.destroy();
  }
}
