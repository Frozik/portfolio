import { describe, expect, it } from 'vitest';

import { pointOnSpline } from './spline';

const points = [
  { x: 0, y: 0 },
  { x: 10, y: 5 },
  { x: 20, y: 0 },
];

describe('pointOnSpline', () => {
  it('passes through the first, the middle and the last point', () => {
    expect(pointOnSpline(points, 0)).toEqual({ x: 0, y: 0 });
    expect(pointOnSpline(points, 0.5)).toEqual({ x: 10, y: 5 });
    expect(pointOnSpline(points, 1)).toEqual({ x: 20, y: 0 });
  });

  it('stays at the ends outside 0…1', () => {
    expect(pointOnSpline(points, 2)).toEqual({ x: 20, y: 0 });
  });
});
