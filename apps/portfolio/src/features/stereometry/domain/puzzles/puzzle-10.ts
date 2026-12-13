import type { PuzzleDefinition } from '../types';

/** Hexagonal prism. Where a segment between two lateral edges pierces the plane through three marked points. */
export const PUZZLE_10: PuzzleDefinition = {
  id: 'puzzle_10',
  block: 'point',
  moves: 10,
  camera: {
    center: [0, 0, 0],
    distance: { min: 1.7, max: 7.4, initial: 3.1 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [
      [0.866025, 0.225, 0.5],
      [0, 0.3, -1],
      [0.519615, 0.75, -0.7],
    ],
    segments: [
      [
        [0.866025, 0.225, -0.5],
        [-0.866025, 0.3, 0.5],
      ],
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
    vertices: [[0.422942, 0.244186, -0.244186]],
  },
};
