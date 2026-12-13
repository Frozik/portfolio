import type { PuzzleDefinition } from '../types';

/** Cube. Where the line through a point on a lateral edge and a point on a top edge meets the base plane. */
export const PUZZLE_6: PuzzleDefinition = {
  id: 'puzzle_6',
  block: 'point',
  moves: 3,
  camera: {
    center: [-0.25, 0, 0.125],
    distance: { min: 2.1, max: 9.1, initial: 3.8 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [
      [-0.75, -0.375, 0.75],
      [0.75, 0.75, 0],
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
    vertices: [[-1.25, -0.75, 1]],
  },
};
