import type { PuzzleDefinition } from '../types';

/** Tetrahedron. Where a segment between two skew edges pierces the plane through three marked points. */
export const PUZZLE_9: PuzzleDefinition = {
  id: 'puzzle_9',
  block: 'point',
  moves: 6,
  camera: {
    center: [0, 0.4, 0.282843],
    distance: { min: 2.1, max: 9.1, initial: 3.8 },
    angle: { elevation: Math.PI / 2.35, azimuth: Math.PI / 7 },
    projection: 'perspective',
  },
  input: {
    vertices: [
      [0, 0.56, 0.452548],
      [0.685857, 0.08, -0.395979],
      [-0.391918, -0.4, 0.452549],
    ],
    segments: [
      [
        [0.587878, -0.4, 0.113137],
        [-0.342929, 0.64, -0.19799],
      ],
    ],
    figures: [
      {
        vertices: [
          [0, -0.4, 1.131371],
          [0.979796, -0.4, -0.565685],
          [-0.979796, -0.4, -0.565685],
          [0, 1.2, 0],
        ],
        faces: [
          [0, 1, 2],
          [3, 0, 1],
          [3, 1, 2],
          [3, 2, 0],
        ],
      },
    ],
  },
  expected: {
    vertices: [[0.240184, -0.011518, -0.003081]],
  },
};
