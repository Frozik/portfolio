import type { PuzzleDefinition } from '../types';

/** Cube. The section through a point, parallel to the plane of two given segments. */
export const PUZZLE_35: PuzzleDefinition = {
  id: 'puzzle_35',
  block: 'condition',
  moves: 8,
  camera: {
    center: [0, 0, 0],
    distance: { min: 1.8, max: 7.7, initial: 3.2 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [[-0.75, 0.225, 0.75]],
    segments: [
      [
        [-0.75, 0.45, 0.75],
        [-0.225, -0.75, -0.75],
      ],
      [
        [-0.225, -0.75, -0.75],
        [0.75, 0.45, -0.75],
      ],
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
    faces: [
      [
        [-0.323437, 0.75, 0.75],
        [-0.75, 0.225, 0.75],
        [-0.75, -0.75, -0.042187],
        [-0.042187, -0.75, -0.75],
        [0.75, 0.225, -0.75],
        [0.75, 0.75, -0.323437],
      ],
    ],
  },
};
