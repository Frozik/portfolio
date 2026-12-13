import type { PuzzleDefinition } from '../types';

/** Triangular prism. The section through a segment, parallel to a skew one. */
export const PUZZLE_33: PuzzleDefinition = {
  id: 'puzzle_33',
  block: 'condition',
  moves: 7,
  camera: {
    center: [0, 0, 0.25],
    distance: { min: 1.9, max: 8.2, initial: 3.4 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    segments: [
      [
        [0, -0.3, 1],
        [0.866025, 0.225, -0.5],
      ],
      [
        [0.173205, -0.75, -0.5],
        [-0.519615, 0.75, 0.1],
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
        [0, -0.3, 1],
        [0.866025, 0.225, -0.5],
        [0.759671, 0.75, -0.5],
        [-0.100201, 0.75, 0.826446],
      ],
    ],
  },
};
