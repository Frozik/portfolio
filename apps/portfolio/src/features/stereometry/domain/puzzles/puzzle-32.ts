import type { PuzzleDefinition } from '../types';

/** Triangular prism. The section through a point, parallel to the plane of two given segments. */
export const PUZZLE_32: PuzzleDefinition = {
  id: 'puzzle_32',
  block: 'condition',
  moves: 6,
  camera: {
    center: [0, 0, 0.25],
    distance: { min: 1.9, max: 8.2, initial: 3.4 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [[-0.562916, 0.75, 0.025]],
    segments: [
      [
        [-0.34641, -0.75, -0.5],
        [-0.606217, 0.75, -0.05],
      ],
      [
        [-0.606217, 0.75, -0.05],
        [0.69282, 0.75, -0.2],
      ],
    ],
    figures: [
      {
        vertices: [
          [0, -0.75, 1],
          [0.866025, -0.75, -0.5],
          [-0.866025, -0.75, -0.5],
          [0, 0.75, 1],
          [0.866025, 0.75, -0.5],
          [-0.866025, 0.75, -0.5],
        ],
        faces: [
          [0, 1, 2],
          [3, 4, 5],
          [0, 1, 4, 3],
          [1, 2, 5, 4],
          [2, 0, 3, 5],
        ],
      },
    ],
  },
  expected: {
    faces: [
      [
        [0.643333, 0.75, -0.114286],
        [0.866025, -0.535714, -0.5],
        [0.346409, -0.75, -0.5],
        [-0.790248, -0.75, -0.36875],
        [-0.562916, 0.75, 0.025],
      ],
    ],
  },
};
