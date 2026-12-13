import { FIELD_OF_VIEW_RADIANS, ORTHO_SCALE } from './constants';
import { computeEyePosition, computeRightVector, computeUpVector } from './orbit-camera';
import type { Vec3Array } from './topology-types';
import type { CameraProjection, PuzzleDefinition } from './types';

/** Share of the half-viewport the drawing may fill, leaving room for the overlaid controls. */
const FRAME_FILL = 0.86;

const HALF_FIELD_OF_VIEW_TANGENT = Math.tan(FIELD_OF_VIEW_RADIANS / 2);

const HALF_HEIGHT_PER_DISTANCE: Record<CameraProjection, number> = {
  perspective: HALF_FIELD_OF_VIEW_TANGENT,
  orthographic: ORTHO_SCALE,
};

export interface CameraFitRequest {
  readonly points: readonly Vec3Array[];
  readonly target: Vec3Array;
  readonly azimuth: number;
  readonly elevation: number;
  readonly projection: CameraProjection;
  readonly aspect: number;
}

/** Everything the player has to see: the solids, the given elements and where the answer lies. */
export function puzzleFramingPoints(puzzle: PuzzleDefinition): readonly Vec3Array[] {
  const { input, expected } = puzzle;
  return [
    ...input.figures.flatMap(figure => figure.vertices),
    ...(input.vertices ?? []),
    ...(input.segments ?? []).flat(),
    ...(expected.vertices ?? []),
    ...(expected.lines ?? []).flat(),
    ...(expected.faces ?? []).flat(),
  ];
}

/** The smallest orbit distance at which every point lies inside the viewport of the given aspect. */
export function fitCameraDistance(request: CameraFitRequest): number {
  const { points, target, azimuth, elevation, projection, aspect } = request;
  const right = computeRightVector(azimuth);
  const up = computeUpVector(azimuth, elevation);
  const back = computeEyePosition([0, 0, 0], azimuth, elevation, 1);
  const verticalReach = HALF_HEIGHT_PER_DISTANCE[projection] * FRAME_FILL;
  const horizontalReach = verticalReach * aspect;

  let distance = 0;
  for (const point of points) {
    const offset: Vec3Array = [point[0] - target[0], point[1] - target[1], point[2] - target[2]];
    const x = Math.abs(dot(offset, right));
    const y = Math.abs(dot(offset, up));
    const depth = projection === 'perspective' ? dot(offset, back) : 0;
    distance = Math.max(distance, depth + x / horizontalReach, depth + y / verticalReach);
  }
  return distance;
}

function dot(a: Vec3Array, b: Vec3Array): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
