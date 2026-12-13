import type { PuzzleDefinition } from '../types';

/** Regular octahedron. The section through a point, parallel to the plane of two given segments. */
export const PUZZLE_36: PuzzleDefinition = {
  id: 'puzzle_36',
  block: 'condition',
  moves: 10,
  camera: {
    center: [0, 0, 0],
    distance: { min: 1.5, max: 6.7, initial: 2.8 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [[-0.825, 0, 0.275]],
    segments: [
      [
        [-0.715, 0, -0.385],
        [0.44, 0, -0.66],
      ],
      [
        [0.44, 0, -0.66],
        [0, -0.33, 0.77],
      ],
    ],
    figures: [
      {
        vertices: [
          [0, -1.1, 0],
          [0, 0, 1.1],
          [1.1, 0, 0],
          [0, 0, -1.1],
          [-1.1, 0, 0],
          [0, 1.1, 0],
        ],
        faces: [
          [0, 1, 2],
          [0, 2, 3],
          [0, 3, 4],
          [0, 4, 1],
          [5, 2, 1],
          [5, 3, 2],
          [5, 4, 3],
          [5, 1, 4],
        ],
      },
    ],
  },
  expected: {
    faces: [
      [
        [0.951923, 0, -0.148077],
        [1.056903, -0.043097, 0],
        [0, -0.203639, 0.896361],
        [-0.825, 0, 0.275],
        [-1.019963, 0.080037, 0],
        [0, 0.234968, -0.865032],
      ],
    ],
  },
};
