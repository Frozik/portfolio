export interface Point {
  readonly x: number;
  readonly y: number;
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (p2 - p0) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (3 * p1 - p0 - 3 * p2 + p3) * t3)
  );
}

/** A point on the Catmull-Rom curve through all points; `progress` runs 0…1 over equal segments. */
export function pointOnSpline(points: readonly Point[], progress: number): Point {
  const segments = points.length - 1;
  const scaled = Math.min(Math.max(progress, 0), 1) * segments;
  const index = Math.min(Math.floor(scaled), segments - 1);
  const t = scaled - index;
  const at = (offset: number): Point =>
    points[Math.min(Math.max(index + offset, 0), points.length - 1)];
  const [p0, p1, p2, p3] = [at(-1), at(0), at(1), at(2)];
  return { x: catmullRom(p0.x, p1.x, p2.x, p3.x, t), y: catmullRom(p0.y, p1.y, p2.y, p3.y, t) };
}
