import type { PuzzleDefinition } from '../types';

/** Pentagonal prism. The trace the plane through three marked points leaves on the base plane. */
export const PUZZLE_17: PuzzleDefinition = {
  id: 'puzzle_17',
  block: 'line',
  moves: 9,
  camera: {
    center: [-0.238654, 0, 0.205884],
    distance: { min: 2.4, max: 10.3, initial: 4.3 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [
      [0.618187, 0.75, 0.550861],
      [-0.587785, 0.225, -0.809017],
      [-0.713293, -0.75, 0.481763],
    ],
    figures: [
      {
        vertices: [
          [0, -0.75, 1],
          [0.951057, -0.75, 0.309017],
          [0.587785, -0.75, -0.809017],
          [-0.587785, -0.75, -0.809017],
          [-0.951057, -0.75, 0.309017],
          [0, 0.75, 1],
          [0.951057, 0.75, 0.309017],
          [0.587785, 0.75, -0.809017],
          [-0.587785, 0.75, -0.809017],
          [-0.951057, 0.75, 0.309017],
        ],
        faces: [
          [0, 1, 2, 3, 4],
          [5, 6, 7, 8, 9],
          [0, 1, 6, 5],
          [1, 2, 7, 6],
          [2, 3, 8, 7],
          [3, 4, 9, 8],
          [4, 0, 5, 9],
        ],
      },
    ],
  },
  expected: {
    lines: [
      [
        [-0.303886, -0.75, 1.220786],
        [-1.428365, -0.75, -0.809017],
      ],
    ],
  },
};
