import type { PuzzleDefinition } from '../types';

/** Oblique square pyramid. The section through a point, parallel to the plane of two given segments. */
export const PUZZLE_37: PuzzleDefinition = {
  id: 'puzzle_37',
  block: 'condition',
  moves: 12,
  camera: {
    center: [0, 0.15, 0],
    distance: { min: 1.9, max: 8.2, initial: 3.4 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [[-0.8, -0.75, 0.2]],
    segments: [
      [
        [0.78, -0.03, -0.14],
        [-0.6375, -0.3, -0.0875],
      ],
      [
        [-0.6375, -0.3, -0.0875],
        [0.1575, -0.12, -0.7725],
      ],
    ],
    figures: [
      {
        vertices: [
          [0, -0.75, 1],
          [1, -0.75, 0],
          [0, -0.75, -1],
          [-1, -0.75, 0],
          [0.45, 1.05, -0.35],
        ],
        faces: [
          [0, 1, 2, 3],
          [4, 0, 1],
          [4, 1, 2],
          [4, 2, 3],
          [4, 3, 0],
        ],
      },
    ],
  },
  expected: {
    faces: [
      [
        [0.031579, -0.623684, 0.905263],
        [-0.8, -0.75, 0.2],
        [-0.875, -0.75, -0.125],
        [0.0525, -0.54, -0.924167],
        [0.898462, -0.417692, -0.064615],
      ],
    ],
  },
};
