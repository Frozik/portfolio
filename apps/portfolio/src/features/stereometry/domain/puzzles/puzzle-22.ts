import type { PuzzleDefinition } from '../types';

/** Pentagonal frustum. The section through three points on its edges. */
export const PUZZLE_22: PuzzleDefinition = {
  id: 'puzzle_22',
  block: 'section',
  moves: 6,
  camera: {
    center: [0, 0, 0.095492],
    distance: { min: 1.7, max: 7.4, initial: 3.1 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [
      [0.508434, -0.24, -0.6998],
      [-0.678603, -0.6, -0.529508],
      [-0.453151, 0.6, -0.045262],
    ],
    figures: [
      {
        vertices: [
          [0, -0.6, 1],
          [0.951057, -0.6, 0.309017],
          [0.587785, -0.6, -0.809017],
          [-0.587785, -0.6, -0.809017],
          [-0.951057, -0.6, 0.309017],
          [0, 0.6, 0.55],
          [0.523081, 0.6, 0.169959],
          [0.323282, 0.6, -0.444959],
          [-0.323282, 0.6, -0.444959],
          [-0.523081, 0.6, 0.169959],
        ],
        faces: [
          [0, 1, 2, 3, 4],
          [5, 6, 7, 8, 9],
          [0, 1, 6, 5],
          [1, 2, 7, 6],
          [2, 3, 8, 7],
          [3, 4, 9, 8],
          [4, 0, 5, 9],
        ],
      },
    ],
  },
  expected: {
    faces: [
      [
        [0.377103, 0.6, -0.279315],
        [0.508434, -0.239998, -0.699799],
        [0.312895, -0.6, -0.809017],
        [-0.678603, -0.6, -0.529508],
        [-0.453151, 0.6, -0.045262],
      ],
    ],
  },
};
