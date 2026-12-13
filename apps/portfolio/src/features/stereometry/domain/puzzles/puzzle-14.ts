import type { PuzzleDefinition } from '../types';

/** Oblique triangular prism. The trace the plane through three marked points leaves on the base plane. */
export const PUZZLE_14: PuzzleDefinition = {
  id: 'puzzle_14',
  block: 'line',
  moves: 5,
  camera: {
    center: [-0.616025, 0, 0.625],
    distance: { min: 3.3, max: 14.4, initial: 6 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [
      [1.166025, 0.14, -0.38],
      [0.1, -0.42, 1.04],
      [-0.716025, -0.28, -0.44],
    ],
    figures: [
      {
        vertices: [
          [0, -0.7, 1],
          [0.866025, -0.7, -0.5],
          [-0.866025, -0.7, -0.5],
          [0.5, 0.7, 1.2],
          [1.366025, 0.7, -0.3],
          [-0.366025, 0.7, -0.3],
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
    lines: [
      [
        [-0.433012, -0.7, 1.75],
        [-2.598075, -0.7, -0.5],
      ],
    ],
  },
};
