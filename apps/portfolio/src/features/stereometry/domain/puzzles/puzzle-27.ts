import type { PuzzleDefinition } from '../types';

/** Hexagonal prism. The section through three points on its edges. */
export const PUZZLE_27: PuzzleDefinition = {
  id: 'puzzle_27',
  block: 'section',
  moves: 8,
  camera: {
    center: [0, 0, 0],
    distance: { min: 1.7, max: 7.4, initial: 3.1 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [
      [-0.69282, 0.75, -0.6],
      [-0.866025, 0.45, 0.5],
      [-0.866025, 0.75, 0.3],
    ],
    figures: [
      {
        vertices: [
          [0, -0.75, 1],
          [0.866025, -0.75, 0.5],
          [0.866025, -0.75, -0.5],
          [0, -0.75, -1],
          [-0.866025, -0.75, -0.5],
          [-0.866025, -0.75, 0.5],
          [0, 0.75, 1],
          [0.866025, 0.75, 0.5],
          [0.866025, 0.75, -0.5],
          [0, 0.75, -1],
          [-0.866025, 0.75, -0.5],
          [-0.866025, 0.75, 0.5],
        ],
        faces: [
          [0, 1, 2, 3, 4, 5],
          [6, 7, 8, 9, 10, 11],
          [0, 1, 7, 6],
          [1, 2, 8, 7],
          [2, 3, 9, 8],
          [3, 4, 10, 9],
          [4, 5, 11, 10],
          [5, 0, 6, 11],
        ],
      },
    ],
  },
  expected: {
    faces: [
      [
        [-0.866025, 0.75, 0.3],
        [-0.69282, 0.75, -0.6],
        [-0.476314, -0.75, -0.725],
        [-0.727461, -0.75, 0.58],
        [-0.866025, 0.45, 0.5],
      ],
    ],
  },
};
