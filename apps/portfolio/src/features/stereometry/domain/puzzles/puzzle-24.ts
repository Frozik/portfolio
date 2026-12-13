import type { PuzzleDefinition } from '../types';

/** Square pyramid. The section through three points on its edges. */
export const PUZZLE_24: PuzzleDefinition = {
  id: 'puzzle_24',
  block: 'section',
  moves: 7,
  camera: {
    center: [0, 0.15, 0],
    distance: { min: 1.9, max: 8.2, initial: 3.4 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [
      [0.75, -0.75, 0.25],
      [0.3, 0.51, 0],
      [-0.8, -0.39, 0],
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
        [-0.8, -0.39, 0],
        [-0.965517, -0.75, 0.034483],
        [0.75, -0.75, 0.25],
        [0.3, 0.51, 0],
        [0, 0.879921, -0.094488],
      ],
    ],
  },
};
