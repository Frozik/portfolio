import type { PuzzleDefinition } from '../types';

/** undefined */
export const PUZZLE_2: PuzzleDefinition = {
  id: 'puzzle_2',
  block: 'projection',
  moves: 4,
  camera: {
    center: [0.225, 0, -0.264375],
    distance: { min: 2.4, max: 10.3, initial: 4.3 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [
      [0.675, 0.28, 0.33],
      [-0.18, -0.28, -0.675],
    ],
    figures: [
      {
        vertices: [
          [0, -0.7, 0.9],
          [0.9, -0.7, 0],
          [0, -0.7, -0.9],
          [-0.9, -0.7, 0],
          [0.45, 0.7, 0.6],
          [1.35, 0.7, -0.3],
          [0.45, 0.7, -1.2],
          [-0.45, 0.7, -0.3],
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
    vertices: [[-0.82125, -0.7, -1.42875]],
  },
};
