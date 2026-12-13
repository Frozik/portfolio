import type { PuzzleDefinition } from '../types';

/** Pentagonal pyramid. The section through a point on a lateral edge, parallel to two given segments. */
export const PUZZLE_31: PuzzleDefinition = {
  id: 'puzzle_31',
  block: 'condition',
  moves: 6,
  camera: {
    center: [0, 0.15, -0.129509],
    distance: { min: 2, max: 8.6, initial: 3.6 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [[0.264503, 0.24, -0.364058]],
    segments: [
      [
        [0.951057, -0.75, 0.309017],
        [-0.951057, -0.75, 0.309017],
      ],
      [
        [0, -0.75, -0.809017],
        [0, 0.06, -1.259017],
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
          [0, 1.05, 0],
        ],
        faces: [
          [0, 1, 2, 3, 4],
          [5, 0, 1],
          [5, 1, 2],
          [5, 2, 3],
          [5, 3, 4],
          [5, 4, 0],
        ],
      },
    ],
  },
  expected: {
    faces: [
      [
        [-0.264503, 0.24, -0.364058],
        [0.264503, 0.24, -0.364058],
        [0.911067, -0.75, 0.185942],
        [-0.911067, -0.75, 0.185942],
      ],
    ],
  },
};
