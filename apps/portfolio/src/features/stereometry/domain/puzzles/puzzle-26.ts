import type { PuzzleDefinition } from '../types';

/** Pentagonal pyramid. The section through three points on its edges. */
export const PUZZLE_26: PuzzleDefinition = {
  id: 'puzzle_26',
  block: 'section',
  moves: 7,
  camera: {
    center: [0, 0.15, 0.095492],
    distance: { min: 1.9, max: 8.4, initial: 3.5 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [
      [0.352671, -0.03, -0.48541],
      [-0.678603, -0.75, -0.529508],
      [0.760846, -0.75, 0.447214],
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
        [-0.489942, -0.450372, -0.674348],
        [-0.678603, -0.75, -0.529508],
        [0.760846, -0.75, 0.447214],
        [0.822388, -0.506476, 0.26721],
        [0.352671, -0.03, -0.48541],
      ],
    ],
  },
};
