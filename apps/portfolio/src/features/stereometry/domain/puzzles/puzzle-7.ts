import type { PuzzleDefinition } from '../types';

/** Square pyramid. Where the line through points on two opposite lateral edges pierces the diagonal plane through the other two. */
export const PUZZLE_7: PuzzleDefinition = {
  id: 'puzzle_7',
  block: 'point',
  moves: 4,
  camera: {
    center: [0, 0.15, 0],
    distance: { min: 1.9, max: 8.2, initial: 3.4 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [
      [0, -0.3, 0.75],
      [0, 0.33, -0.4],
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
    vertices: [[0, 0.11087, 0]],
  },
};
