import { INSTANCE_BYTES, type InstanceWriter } from './instance-writer';
import type { SpriteAtlas } from './sprite-atlas';
import spriteShaderSource from './sprites.wgsl?raw';
import type { ViewUniforms } from './view-uniforms';

const INSTANCE_LAYOUT: GPUVertexBufferLayout = {
  arrayStride: INSTANCE_BYTES,
  stepMode: 'instance',
  attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x2' },
    { shaderLocation: 1, offset: 8, format: 'float32x2' },
    { shaderLocation: 2, offset: 16, format: 'float32x2' },
    { shaderLocation: 3, offset: 24, format: 'float32x4' },
    { shaderLocation: 4, offset: 40, format: 'float32x4' },
    { shaderLocation: 5, offset: 56, format: 'float32x2' },
  ],
};

const BLENDS: Readonly<Record<'alpha' | 'add', GPUBlendState>> = {
  alpha: {
    color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
    alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
  },
  add: {
    color: { srcFactor: 'one', dstFactor: 'one' },
    alpha: { srcFactor: 'zero', dstFactor: 'one' },
  },
};

const INITIAL_INSTANCE_CAPACITY = 4096;

/**
 * Everything above the ground: the frame's instances are uploaded in a single write and drawn as
 * instanced quads off the atlas, one draw per run of the same blend mode.
 */
export class SpriteDrawer {
  private readonly pipelines: Readonly<Record<'alpha' | 'add', GPURenderPipeline>>;
  private readonly bindGroup: GPUBindGroup;
  private instanceBuffer: GPUBuffer;
  private capacity = INITIAL_INSTANCE_CAPACITY;

  constructor(
    private readonly device: GPUDevice,
    format: GPUTextureFormat,
    viewUniforms: ViewUniforms,
    atlas: SpriteAtlas,
    private readonly instances: InstanceWriter
  ) {
    const module = device.createShaderModule({ code: spriteShaderSource });
    const layout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: {} },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {} },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: {} },
      ],
    });
    const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] });
    const pipelineFor = (blend: GPUBlendState): GPURenderPipeline =>
      device.createRenderPipeline({
        layout: pipelineLayout,
        vertex: { module, entryPoint: 'vertexMain', buffers: [INSTANCE_LAYOUT] },
        fragment: { module, entryPoint: 'fragmentMain', targets: [{ format, blend }] },
        primitive: { topology: 'triangle-list' },
      });
    this.pipelines = { alpha: pipelineFor(BLENDS.alpha), add: pipelineFor(BLENDS.add) };
    this.bindGroup = device.createBindGroup({
      layout,
      entries: [
        { binding: 0, resource: { buffer: viewUniforms.buffer } },
        { binding: 1, resource: atlas.texture.createView() },
        {
          binding: 2,
          resource: device.createSampler({ magFilter: 'linear', minFilter: 'linear' }),
        },
      ],
    });
    this.instanceBuffer = this.createInstanceBuffer(this.capacity);
  }

  /** Uploads the frame's instances; call before the pass that draws them. */
  upload(): void {
    const { instances } = this;
    if (instances.count > this.capacity) {
      this.instanceBuffer.destroy();
      this.capacity = Math.max(instances.count, this.capacity * 2);
      this.instanceBuffer = this.createInstanceBuffer(this.capacity);
    }
    if (instances.count > 0) {
      this.device.queue.writeBuffer(
        this.instanceBuffer,
        0,
        instances.floats.buffer,
        0,
        instances.count * INSTANCE_BYTES
      );
    }
  }

  encode(pass: GPURenderPassEncoder): void {
    const { instances } = this;
    if (instances.count === 0) {
      return;
    }
    pass.setBindGroup(0, this.bindGroup);
    pass.setVertexBuffer(0, this.instanceBuffer);
    for (const batch of instances.batches) {
      pass.setPipeline(this.pipelines[batch.blend]);
      pass.draw(6, batch.count, 0, batch.first);
    }
  }

  dispose(): void {
    this.instanceBuffer.destroy();
  }

  private createInstanceBuffer(capacity: number): GPUBuffer {
    return this.device.createBuffer({
      size: capacity * INSTANCE_BYTES,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
  }
}
