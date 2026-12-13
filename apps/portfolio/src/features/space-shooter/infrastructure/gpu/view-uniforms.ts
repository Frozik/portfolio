import { isNil } from 'lodash-es';

import type { World } from '../../domain/sim/world';
import type { Viewport } from './viewport';

const CAMERA_FLOATS = 8;
/** The terrain pass bends the view under this many of the newest waves. */
const LENS_COUNT = 6;
const LENS_FLOATS = 8;
const VIEW_FLOATS = CAMERA_FLOATS + LENS_COUNT * LENS_FLOATS;

/**
 * The camera both passes read — where the window is on the world and the track, and the clock —
 * and the waves the terrain pass bends the view under.
 */
export class ViewUniforms {
  readonly buffer: GPUBuffer;
  private readonly data = new Float32Array(VIEW_FLOATS);

  constructor(private readonly device: GPUDevice) {
    this.buffer = device.createBuffer({
      size: VIEW_FLOATS * Float32Array.BYTES_PER_ELEMENT,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
  }

  write(world: World, viewport: Viewport, time: number): void {
    const { data } = this;
    data[0] = world.cameraX;
    data[1] = world.scroll;
    data[2] = world.level.view.width;
    data[3] = viewport.worldHeight;
    data[4] = world.level.field.width;
    data[5] = time;
    data[6] = viewport.top;
    this.writeLenses(world);
    this.device.queue.writeBuffer(this.buffer, 0, data);
  }

  private writeLenses(world: World): void {
    const { data } = this;
    const waves = world.enemyWaves;
    const first = Math.max(0, waves.length - LENS_COUNT);
    for (let index = 0; index < LENS_COUNT; index++) {
      const offset = CAMERA_FLOATS + index * LENS_FLOATS;
      const wave = waves.at(first + index);
      if (isNil(wave)) {
        data[offset + 6] = 0;
        continue;
      }
      data[offset] = wave.x;
      data[offset + 1] = wave.y;
      data[offset + 2] = wave.radius;
      data[offset + 3] = wave.width;
      data[offset + 4] = wave.angle;
      data[offset + 5] = wave.arcHalf;
      data[offset + 6] = Math.max(0, 1 - wave.radius / wave.reach);
    }
  }

  dispose(): void {
    this.buffer.destroy();
  }
}
