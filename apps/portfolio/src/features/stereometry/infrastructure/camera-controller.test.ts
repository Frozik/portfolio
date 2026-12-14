import { describe, expect, it } from 'vitest';

import type { Vec3Array } from '../domain/topology-types';
import { createOrbitalCameraController } from './camera-controller';

const FRAMING_POINTS: readonly Vec3Array[] = [
  [-1, -1, -1],
  [1, 1, 1],
];
const GLIDE_FRAMES = 200;
const ZOOM_IN = 0.9;

function createCamera() {
  return createOrbitalCameraController(
    document.createElement('canvas'),
    undefined,
    FRAMING_POINTS,
    () => 'rotate'
  );
}

function glide(camera: ReturnType<typeof createCamera>): void {
  let frame = 0;
  while (frame < GLIDE_FRAMES && camera.tick()) {
    frame += 1;
  }
}

describe('orbital camera keyboard moves', () => {
  it('a rotate nudge turns the camera around the figure at the same height and distance', () => {
    const camera = createCamera();
    const [startX, startY, startZ] = camera.getEyePosition();
    const distance = camera.getDistance();

    camera.nudge('rotate', 1, 0);
    expect(camera.tick()).toBe(true);
    glide(camera);

    const [endX, endY, endZ] = camera.getEyePosition();
    expect(Math.hypot(endX - startX, endZ - startZ)).toBeGreaterThan(0);
    expect(endY).toBeCloseTo(startY);
    expect(camera.getDistance()).toBe(distance);
    camera.destroy();
  });

  it('a pan nudge up moves the camera down, so the figure rises on screen', () => {
    const camera = createCamera();
    const startY = camera.getEyePosition()[1];

    camera.nudge('pan', 0, -1);
    glide(camera);

    expect(camera.getEyePosition()[1]).toBeLessThan(startY);
    camera.destroy();
  });

  it('zooming in brings the camera closer and zooming out takes it back', () => {
    const camera = createCamera();
    const startDistance = camera.getDistance();

    camera.zoom(ZOOM_IN);
    glide(camera);
    const closerDistance = camera.getDistance();
    camera.zoom(1 / ZOOM_IN);
    glide(camera);

    expect(closerDistance).toBeLessThan(startDistance);
    expect(camera.getDistance()).toBeCloseTo(startDistance);
    camera.destroy();
  });
});
