import type { PuzzleDefinition } from '../types';

/** undefined */
export const PUZZLE_4: PuzzleDefinition = {
  id: 'puzzle_4',
  block: 'projection',
  moves: 6,
  camera: {
    center: [0, 0.15, 0],
    distance: { min: 1.9, max: 8.2, initial: 3.4 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    segments: [
      [
        [0.26, -0.12, 0.39],
        [0.225, 0.15, -0.275],
      ],
      [
        [0.225, 0.15, -0.275],
        [-0.21, -0.21, -0.49],
      ],
      [
        [-0.21, -0.21, -0.49],
        [0.26, -0.12, 0.39],
      ],
    ],
    figures: [
      {
        vertices: [
          [0, -0.75, 1],
          [1, -0.75, 0],
          [0, -0.75, -1],
          [-1, -0.75, 0],
          [0, 1.05, 0],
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
        [0.4, -0.75, 0.6],
        [0.45, -0.75, -0.55],
        [-0.3, -0.75, -0.7],
      ],
    ],
  },
};
