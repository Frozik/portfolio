import type { PuzzleDefinition } from '../types';

/** Cube. The trace the plane through three marked points leaves on the base plane. */
export const PUZZLE_12: PuzzleDefinition = {
  id: 'puzzle_12',
  block: 'line',
  moves: 4,
  camera: {
    center: [-0.0875, 0, -0.151923],
    distance: { min: 2, max: 8.6, initial: 3.6 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [
      [-0.225, 0.75, 0.75],
      [0.75, 0.75, -0.3],
      [-0.75, -0.375, 0.75],
    ],
    figures: [
      {
        vertices: [
          [-0.75, -0.75, 0.75],
          [0.75, -0.75, 0.75],
          [0.75, -0.75, -0.75],
          [-0.75, -0.75, -0.75],
          [-0.75, 0.75, 0.75],
          [0.75, 0.75, 0.75],
          [0.75, 0.75, -0.75],
          [-0.75, 0.75, -0.75],
        ],
        faces: [
          [0, 1, 2, 3],
          [4, 5, 6, 7],
          [0, 1, 5, 4],
          [1, 2, 6, 5],
          [2, 3, 7, 6],
          [3, 0, 4, 7],
        ],
      },
    ],
  },
  expected: {
    lines: [
      [
        [-0.925, -0.75, 0.75],
        [0.75, -0.75, -1.053846],
      ],
    ],
  },
};
