import { isNil } from 'lodash-es';

import type { World } from '../../domain/sim/world';
import { type Sandworm, sandwormMound } from './sandworm-motion';
import type { Viewport } from './viewport';

const CAMERA_FLOATS = 8;
/** The terrain pass bends the view under this many of the newest waves. */
const LENS_COUNT = 6;
const LENS_FLOATS = 8;
/** The terrain pass raises the dunes over this many worms. */
const BURROW_COUNT = 4;
const BURROW_FLOATS = 8;
const LENS_OFFSET = CAMERA_FLOATS;
const BURROW_OFFSET = LENS_OFFSET + LENS_COUNT * LENS_FLOATS;
const VIEW_FLOATS = BURROW_OFFSET + BURROW_COUNT * BURROW_FLOATS;

/**
 * The camera both passes read — where the window is on the world and the track, and the clock —
 * the waves the terrain pass bends the view under, and the worms it raises the dunes over.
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

  write(world: World, viewport: Viewport, time: number, worms: readonly Sandworm[]): void {
    const { data } = this;
    data[0] = world.cameraX;
    data[1] = world.scroll;
    data[2] = world.level.view.width;
    data[3] = viewport.worldHeight;
    data[4] = world.level.field.width;
    data[5] = time;
    data[6] = viewport.top;
    this.writeLenses(world);
    this.writeBurrows(worms, world.scroll);
    this.device.queue.writeBuffer(this.buffer, 0, data);
  }

  private writeLenses(world: World): void {
    const { data } = this;
    const waves = world.enemyWaves;
    const first = Math.max(0, waves.length - LENS_COUNT);
    for (let index = 0; index < LENS_COUNT; index++) {
      const offset = LENS_OFFSET + index * LENS_FLOATS;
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

  private writeBurrows(worms: readonly Sandworm[], scroll: number): void {
    const { data } = this;
    for (let index = 0; index < BURROW_COUNT; index++) {
      const offset = BURROW_OFFSET + index * BURROW_FLOATS;
      const worm = worms.at(index);
      if (isNil(worm)) {
        data[offset + 6] = 0;
        continue;
      }
      const { head, middle, tail, height, radius } = sandwormMound(worm, scroll);
      data.set([head.x, head.y, middle.x, middle.y, tail.x, tail.y, height, radius], offset);
    }
  }

  dispose(): void {
    this.buffer.destroy();
  }
}
