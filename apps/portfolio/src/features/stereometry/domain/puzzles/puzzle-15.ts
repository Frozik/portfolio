import type { PuzzleDefinition } from '../types';

/** Right pentagonal prism. The line where two planes, each spanned by a pair of segments, meet. */
export const PUZZLE_15: PuzzleDefinition = {
  id: 'puzzle_15',
  block: 'line',
  moves: 6,
  camera: {
    center: [0, 0, 0],
    distance: { min: 3, max: 10, initial: 5.5 },
    angle: { elevation: Math.PI / 2.4, azimuth: Math.PI / 6 },
    projection: 'perspective',
  },
  input: {
    segments: [
      [
        [0, 0, 1],
        [0.587785, 0, -0.809017],
      ],
      [
        [0.587785, 0, -0.809017],
        [-0.951057, 0.4, 0.309017],
      ],
      [
        [0.475529, -0.75, 0.654509],
        [0.769421, 0.75, -0.25],
      ],
      [
        [0.769421, 0.75, -0.25],
        [-0.769423, -0.75, -0.25],
      ],
    ],
    figures: [
      {
        vertices: [
          [0, -0.75, 1],
          [0.951057, -0.75, 0.309017],
          [0.587785, -0.75, -0.809017],
          [-0.587785, -0.75, -0.809017],
          [-0.951057, -0.75, 0.309017],
          [0, 0.75, 1],
          [0.951057, 0.75, 0.309017],
          [0.587785, 0.75, -0.809017],
          [-0.587785, 0.75, -0.809017],
          [-0.951057, 0.75, 0.309017],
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
    lines: [
      [
        [0.759064, -0.197299, 0.448551],
        [-0.418241, 0.342306, -0.809017],
      ],
    ],
  },
};
