import { vec3 } from 'wgpu-matrix';

import { fitCameraDistance, puzzleFramingPoints } from './camera-fit';
import type { CameraFitRequest } from './camera-fit';
import { computeMvpMatrix, computeProjectionMatrix } from './camera-projection';
import {
  computeEyePosition,
  computeUpVector,
  computeViewMatrix,
  resolveCameraSettings,
} from './orbit-camera';
import { PUZZLES } from './puzzles/registry';
import type { Vec3Array } from './topology-types';
import type { CameraProjection } from './types';

const PHONE_PORTRAIT_ASPECT = 390 / 760;
const DESKTOP_ASPECT = 1920 / 960;
const NDC_EDGE = 1;

function largestScreenCoordinate(request: CameraFitRequest, distance: number): number {
  const { target, azimuth, elevation, projection, aspect } = request;
  const view = computeViewMatrix(
    computeEyePosition(target, azimuth, elevation, distance),
    target,
    computeUpVector(azimuth, elevation)
  );
  const mvp = computeMvpMatrix(computeProjectionMatrix(projection, aspect, distance), view);
  return Math.max(
    ...request.points.map(point => {
      const clip = vec3.transformMat4(vec3.fromValues(...point), mvp);
      return Math.max(Math.abs(clip[0]), Math.abs(clip[1]));
    })
  );
}

function fitRequest(
  points: readonly Vec3Array[],
  projection: CameraProjection,
  aspect: number
): CameraFitRequest {
  return { points, target: [0, 0, 0], azimuth: 0.4, elevation: 1.2, projection, aspect };
}

const CUBE: readonly Vec3Array[] = [-1, 1].flatMap(x =>
  [-1, 1].flatMap(y => [-1, 1].map((z): Vec3Array => [x, y, z]))
);

describe('fitCameraDistance', () => {
  it.each(PUZZLES.map(puzzle => [puzzle.id, puzzle] as const))(
    'keeps the whole of %s on a portrait phone screen',
    (_id, puzzle) => {
      const settings = resolveCameraSettings(puzzle.camera);
      const request: CameraFitRequest = {
        points: puzzleFramingPoints(puzzle),
        target: settings.center,
        azimuth: settings.azimuth,
        elevation: settings.elevation,
        projection: settings.projection,
        aspect: PHONE_PORTRAIT_ASPECT,
      };

      expect(largestScreenCoordinate(request, fitCameraDistance(request))).toBeLessThan(NDC_EDGE);
    }
  );

  it.each<CameraProjection>(['perspective', 'orthographic'])(
    'leaves a margin around the drawing in %s projection',
    projection => {
      const request = fitRequest(CUBE, projection, DESKTOP_ASPECT);

      const reach = largestScreenCoordinate(request, fitCameraDistance(request));

      expect(reach).toBeLessThan(NDC_EDGE);
      expect(reach).toBeGreaterThan(NDC_EDGE * 0.8);
    }
  );

  it('moves the camera back for a narrow viewport', () => {
    expect(
      fitCameraDistance(fitRequest(CUBE, 'perspective', PHONE_PORTRAIT_ASPECT))
    ).toBeGreaterThan(fitCameraDistance(fitRequest(CUBE, 'perspective', DESKTOP_ASPECT)));
  });
});
