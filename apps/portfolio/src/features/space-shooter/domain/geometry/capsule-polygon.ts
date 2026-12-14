export type Point = readonly [number, number];

/** A segment from `a` to `b` thickened by `radius`: a circle when both ends meet. */
export interface Capsule {
  readonly a: Point;
  readonly b: Point;
  readonly radius: number;
}

function isInside(polygon: readonly Point[], [x, y]: Point): boolean {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const [xi, yi] = polygon[index];
    const [xj, yj] = polygon[previous];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function pointToSegment([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const along =
    lengthSquared === 0
      ? 0
      : Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  return Math.hypot(px - (ax + dx * along), py - (ay + dy * along));
}

function cross(origin: Point, a: Point, b: Point): number {
  return (a[0] - origin[0]) * (b[1] - origin[1]) - (a[1] - origin[1]) * (b[0] - origin[0]);
}

function segmentsCross(a: Point, b: Point, c: Point, d: Point): boolean {
  return cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
}

function segmentToSegment(a: Point, b: Point, c: Point, d: Point): number {
  if (segmentsCross(a, b, c, d)) {
    return 0;
  }
  return Math.min(
    pointToSegment(a, c, d),
    pointToSegment(b, c, d),
    pointToSegment(c, a, b),
    pointToSegment(d, a, b)
  );
}

/** Whether a capsule overlaps a simple polygon: it reaches over an edge, or lies wholly inside. */
export function capsuleTouchesPolygon(capsule: Capsule, polygon: readonly Point[]): boolean {
  if (isInside(polygon, capsule.a)) {
    return true;
  }
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    if (
      segmentToSegment(capsule.a, capsule.b, polygon[previous], polygon[index]) < capsule.radius
    ) {
      return true;
    }
  }
  return false;
}
